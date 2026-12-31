/**
 * Objective client-side canvas colorimetry & image-quality metrics.
 * Measured directly on the raw captured pixels (before AI analysis) so the
 * backend vision model can cross-check lighting, sharpness, erythema/redness,
 * specular shine (sebum), and texture contrast objectively.
 */

export interface ObjectivePixelMetrics {
  width: number;
  height: number;
  brightness: number; // 0-255 average luminance
  overexposedPercent: number; // % pixels >= 245 luminance
  underexposedPercent: number; // % pixels <= 35 luminance
  sharpness: number; // Laplacian variance
  sharpnessLabel: "Tajam" | "Cukup" | "Sedikit Buram";
  lightingLabel: "Optimal" | "Agak Gelap" | "Terlalu Terang" | "Tidak Merata";
  skinPixelRatio: number; // 0-1 fraction of crop matching rough skin chroma
  erythemaIndex: number; // 0-100 normalized redness score across skin pixels
  shineIndex: number; // 0-100 specular highlight (sebum/oil) estimate in center
  evennessIndex: number; // 0-100 color/luminance uniformity (higher = more even)
  textureRoughness: number; // 0-100 local high-frequency variation (higher = rougher)
  colorCastNote: string; // e.g. "Cahaya netral", "Agak kekuningan/hangat", "Agak kebiruan"
  leftRightBalanceDelta: number; // luminance delta between left and right halves
}

function isLikelySkin(r: number, g: number, b: number): boolean {
  // Broad YCbCr skin-tone cluster supporting diverse Southeast Asian & global skin tones
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return y > 45 && y < 245 && cb >= 72 && cb <= 135 && cr >= 130 && cr <= 182;
}

export function analyzeImagePixels(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  mirror = false
): ObjectivePixelMetrics | null {
  let srcW = 0;
  let srcH = 0;
  if (source instanceof HTMLVideoElement) {
    srcW = source.videoWidth;
    srcH = source.videoHeight;
  } else if (source instanceof HTMLImageElement) {
    srcW = source.naturalWidth || source.width;
    srcH = source.naturalHeight || source.height;
  } else {
    srcW = source.width;
    srcH = source.height;
  }

  if (!srcW || !srcH) return null;

  const w = 220;
  const h = 220;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  // Focus on central face region (50% width, 68% height)
  const sx = srcW * 0.22;
  const sy = srcH * 0.14;
  const sw = srcW * 0.56;
  const sh = srcH * 0.72;

  if (mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, w, h);

  const img = ctx.getImageData(0, 0, w, h).data;
  const total = w * h;
  const gray = new Float32Array(total);
  const skinMask = new Uint8Array(total);

  let lumSum = 0;
  let over = 0;
  let under = 0;
  let leftLum = 0;
  let leftCount = 0;
  let rightLum = 0;
  let rightCount = 0;

  let skinCount = 0;
  let skinLumSum = 0;
  let skinLumSqSum = 0;
  let erythemaSum = 0;
  let shineCount = 0;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const r = img[p];
      const g = img[p + 1];
      const b = img[p + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      gray[i] = lum;
      lumSum += lum;
      if (lum >= 245) over++;
      if (lum <= 35) under++;

      if (x < w / 2) {
        leftLum += lum;
        leftCount++;
      } else {
        rightLum += lum;
        rightCount++;
      }

      if (isLikelySkin(r, g, b)) {
        skinMask[i] = 1;
        skinCount++;
        skinLumSum += lum;
        skinLumSqSum += lum * lum;
        rSum += r;
        gSum += g;
        bSum += b;

        // Erythema / redness ratio (higher R relative to G/B)
        const redRatio = (r - 0.5 * (g + b)) / (r + g + b + 1);
        erythemaSum += Math.max(0, redRatio);

        // Specular highlight / oily shine detection (bright & low-chroma)
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
        if (lum > 195 && sat < 0.26) {
          shineCount++;
        }
      }
    }
  }

  const brightness = lumSum / total;
  const overexposedPercent = (over / total) * 100;
  const underexposedPercent = (under / total) * 100;
  const leftRightBalanceDelta = Math.abs(
    leftLum / Math.max(1, leftCount) - rightLum / Math.max(1, rightCount)
  );

  // Laplacian variance for focus sharpness (computed on full center crop)
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;
  let skinTextureSum = 0;
  let skinTextureCount = 0;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const lap =
        gray[idx - w] +
        gray[idx + w] +
        gray[idx - 1] +
        gray[idx + 1] -
        4 * gray[idx];
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount++;

      if (skinMask[idx] && skinMask[idx - 1] && skinMask[idx + 1] && skinMask[idx - w] && skinMask[idx + w]) {
        skinTextureSum += Math.abs(lap);
        skinTextureCount++;
      }
    }
  }

  const lapMean = lapSum / Math.max(1, lapCount);
  const sharpness = Math.max(0, lapSqSum / Math.max(1, lapCount) - lapMean * lapMean);

  const skinPixelRatio = skinCount / total;
  const meanSkinLum = skinCount > 0 ? skinLumSum / skinCount : brightness;
  const skinLumStd =
    skinCount > 0
      ? Math.sqrt(Math.max(0, skinLumSqSum / skinCount - meanSkinLum * meanSkinLum))
      : 0;

  // Map raw optical measurements into intuitive 0-100 cosmetic indices
  const avgErythema = skinCount > 0 ? erythemaSum / skinCount : 0;
  const erythemaIndex = Math.round(Math.max(0, Math.min(100, (avgErythema - 0.04) * 520)));

  const rawShine = skinCount > 0 ? shineCount / skinCount : 0;
  const shineIndex = Math.round(Math.max(0, Math.min(100, rawShine * 480)));

  const evennessIndex = Math.round(Math.max(0, Math.min(100, 100 - skinLumStd * 1.45)));

  const avgSkinLap = skinTextureCount > 0 ? skinTextureSum / skinTextureCount : 0;
  const textureRoughness = Math.round(Math.max(0, Math.min(100, avgSkinLap * 6.5)));

  // White balance / color cast estimate on skin region
  let colorCastNote = "Pencahayaan netral";
  if (skinCount > 50) {
    const rMean = rSum / skinCount;
    const gMean = gSum / skinCount;
    const bMean = bSum / skinCount;
    const warmBias = (rMean - bMean) / Math.max(1, gMean);
    if (warmBias > 0.62) {
      colorCastNote = "Cahaya agak hangat/kekuningan (dapat memengaruhi pembacaan kusam & flek)";
    } else if (warmBias < 0.14) {
      colorCastNote = "Cahaya agak dingin/kebiruan (dapat meredam tampilan kemerahan)";
    }
  }

  let lightingLabel: ObjectivePixelMetrics["lightingLabel"] = "Optimal";
  if (brightness < 74 || underexposedPercent > 35) {
    lightingLabel = "Agak Gelap";
  } else if (brightness > 210 || overexposedPercent > 22) {
    lightingLabel = "Terlalu Terang";
  } else if (leftRightBalanceDelta > 34) {
    lightingLabel = "Tidak Merata";
  }

  const sharpnessLabel: ObjectivePixelMetrics["sharpnessLabel"] =
    sharpness > 130 ? "Tajam" : sharpness > 55 ? "Cukup" : "Sedikit Buram";

  return {
    width: srcW,
    height: srcH,
    brightness: Math.round(brightness),
    overexposedPercent: Math.round(overexposedPercent),
    underexposedPercent: Math.round(underexposedPercent),
    sharpness: Math.round(sharpness),
    sharpnessLabel,
    lightingLabel,
    skinPixelRatio: Number(skinPixelRatio.toFixed(2)),
    erythemaIndex,
    shineIndex,
    evennessIndex,
    textureRoughness,
    colorCastNote,
    leftRightBalanceDelta: Math.round(leftRightBalanceDelta),
  };
}
