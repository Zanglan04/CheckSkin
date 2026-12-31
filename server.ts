import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

import express, { type Request, type Response } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "32mb" }));

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_GEMINI_API_KEY");
  }
  return new GoogleGenAI({ apiKey });
}

function normalizeMime(mime?: string): string {
  const clean = (mime || "image/jpeg").toLowerCase().trim();
  if (clean === "image/jpg") return "image/jpeg";
  return ALLOWED_IMAGE_MIME.has(clean) ? clean : "image/jpeg";
}

function stripDataUrlPrefix(input: string): string {
  const idx = input.indexOf(",");
  if (input.startsWith("data:") && idx !== -1) {
    return input.slice(idx + 1).trim();
  }
  return input.trim();
}

function extractRetryableStatus(err: unknown): number {
  const e = err as { status?: number; code?: number; message?: string };
  if (typeof e?.status === "number") return e.status;
  if (typeof e?.code === "number") return e.code;
  const msg = String(e?.message || "");
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) return 429;
  if (msg.includes("403") || msg.includes("PERMISSION_DENIED")) return 403;
  if (msg.includes("400") || msg.includes("API_KEY_INVALID")) return 400;
  if (msg.includes("404") || msg.includes("NOT_FOUND")) return 404;
  if (msg.includes("503") || msg.includes("UNAVAILABLE")) return 503;
  return 500;
}

async function withTransientRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = extractRetryableStatus(err);
      const retryable = status === 503 || status === 500 || status === 502 || status === 504;
      if (!retryable || attempt === retries) break;
      await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function safeJsonParse(raw: string) {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function severityFromScore(score: number): "Baik" | "Ringan" | "Sedang" | "Perlu Perhatian" {
  if (score >= 82) return "Baik";
  if (score >= 65) return "Ringan";
  if (score >= 45) return "Sedang";
  return "Perlu Perhatian";
}

const SKIN_ANALYSIS_SCHEMA = {
  type: "object",
  properties: {
    faceDetected: {
      type: "boolean",
      description: "True hanya jika wajah manusia terlihat cukup jelas untuk dianalisis.",
    },
    imageQuality: {
      type: "object",
      properties: {
        score: { type: "integer", description: "Skor kualitas foto 0-100." },
        lighting: { type: "string", enum: ["Optimal", "Kurang Cahaya", "Terlalu Terang", "Tidak Merata"] },
        focus: { type: "string", enum: ["Tajam", "Sedikit Buram", "Buram"] },
        obstructionNote: {
          type: "string",
          description: "Catatan bila ada tangan, rambut, kacamata, atau sudut yang menghalangi sebagian wajah. Kosong jika jelas.",
        },
        filterOrMakeupDetected: {
          type: "boolean",
          description: "True jika terdeteksi beauty filter/blur halus berlebihan, makeup foundation tebal, atau pencahayaan berlebihan yang menutupi tekstur pori asli.",
        },
        lightingBiasWarning: {
          type: "string",
          description: "Peringatan singkat bila bias warna lampu/flash dapat menggeser skor kemerahan atau flek. Kosong jika netral.",
        },
        retakeRequired: {
          type: "boolean",
          description: "True jika foto terlalu gelap/buram/tertutup sehingga pengguna disarankan kuat mengambil foto ulang.",
        },
        retakeAdvice: {
          type: "string",
          description: "Saran spesifik pengambilan foto ulang agar akurasi meningkat.",
        },
      },
      required: [
        "score",
        "lighting",
        "focus",
        "obstructionNote",
        "filterOrMakeupDetected",
        "lightingBiasWarning",
        "retakeRequired",
        "retakeAdvice",
      ],
    },
    primarySplit: {
      type: "object",
      properties: {
        bermasalahPercent: {
          type: "integer",
          description: "Persentase area kulit wajah terlihat yang menunjukkan tanda jerawat, bruntusan, kemerahan, bekas, atau pori tersumbat (0-100).",
        },
        mulusPercent: {
          type: "integer",
          description: "Persentase area kulit wajah terlihat yang tampak bersih/mulus (100 - bermasalahPercent).",
        },
        dominantLabel: {
          type: "string",
          description: "Label singkat kondisi dominan: mis. 'Jerawat', 'Kemerahan', 'Bekas & Pori', 'Minyak & Komedo', atau 'Kondisi Ringan'.",
        },
      },
      required: ["bermasalahPercent", "mulusPercent", "dominantLabel"],
    },
    overallHealthScore: {
      type: "integer",
      description: "Skor kesehatan visual kulit keseluruhan 0-100 (selaras rata-rata tertimbang detailedMetrics).",
    },
    skinType: {
      type: "string",
      enum: ["Berminyak", "Kering", "Kombinasi", "Normal", "Sensitif"],
    },
    undertone: {
      type: "string",
      enum: ["Warm", "Cool", "Neutral", "Tidak Dapat Dipastikan"],
    },
    estimatedSkinAge: {
      type: "integer",
      description: "Perkiraan usia visual kulit berdasarkan tekstur, elastisitas, dan garis halus.",
    },
    confidenceLevel: {
      type: "string",
      enum: ["Tinggi", "Sedang", "Rendah"],
    },
    confidencePercent: {
      type: "integer",
      description: "Tingkat kepercayaan visual analisis (0-100) berdasarkan ketajaman, pencahayaan, ketiadaan filter, dan jumlah sudut foto.",
    },
    summary: {
      type: "string",
      description: "Ringkasan edukatif 2 kalimat singkat Bahasa Indonesia tentang temuan utama di foto ini.",
    },
    detailedMetrics: {
      type: "array",
      description: "Tepat 8 metrik analisis kulit yang dinilai independen.",
      items: {
        type: "object",
        properties: {
          key: {
            type: "string",
            enum: ["acne", "pores", "redness", "pigmentation", "texture", "oiliness", "hydration", "radiance"],
          },
          label: { type: "string" },
          score: {
            type: "integer",
            description: "Skor kondisi 0-100 (semakin tinggi semakin sehat/baik).",
          },
          severity: {
            type: "string",
            enum: ["Baik", "Ringan", "Sedang", "Perlu Perhatian"],
          },
          observation: {
            type: "string",
            description: "Observasi singkat maksimal 12 kata merujuk area aktual.",
          },
        },
        required: ["key", "label", "score", "severity", "observation"],
      },
    },
    zoneAnalysis: {
      type: "array",
      description: "Analisis 5 zona wajah (Dahi, Pipi Kiri, Pipi Kanan, Hidung / T-Zone, Dagu) pada foto UTAMA (Depan) dengan koordinat relatif 0-100.",
      items: {
        type: "object",
        properties: {
          zone: {
            type: "string",
            enum: ["Dahi", "Pipi Kiri", "Pipi Kanan", "Hidung / T-Zone", "Dagu"],
          },
          x: { type: "number", description: "Koordinat horizontal titik tengah zona pada foto depan (0-100%)." },
          y: { type: "number", description: "Koordinat vertikal titik tengah zona pada foto depan (0-100%)." },
          score: { type: "integer", description: "Skor kebersihan/kesehatan zona 0-100." },
          status: {
            type: "string",
            enum: ["Baik", "Ringan", "Sedang", "Perlu Perhatian"],
          },
          primaryConcern: { type: "string" },
          detail: { type: "string", description: "Temuan singkat 1 kalimat untuk zona ini." },
          visible: { type: "boolean" },
          confidence: { type: "integer", description: "Keyakinan pembacaan zona ini (0-100)." },
        },
        required: ["zone", "x", "y", "score", "status", "primaryConcern", "detail", "visible", "confidence"],
      },
    },
    spotMarkers: {
      type: "array",
      description: "Maksimal 10 titik temuan visual paling jelas di foto DEPAN (jangan taruh titik pada kulit bersih).",
      items: {
        type: "object",
        properties: {
          x: { type: "number", description: "Posisi horizontal pada foto depan (0-100%)." },
          y: { type: "number", description: "Posisi vertikal pada foto depan (0-100%)." },
          type: {
            type: "string",
            enum: ["jerawat", "kemerahan", "bekas", "pori", "flek"],
          },
          severity: { type: "string", enum: ["ringan", "sedang", "tinggi"] },
          label: { type: "string", description: "Label singkat (2-4 kata), mis. 'Papula merah kecil'." },
          confidence: { type: "integer", description: "Keyakinan visual titik ini (0-100). Hanya >= 60." },
        },
        required: ["x", "y", "type", "severity", "label", "confidence"],
      },
    },
    recommendedIngredients: {
      type: "array",
      description: "3-4 kandungan skincare paling relevan dan ringkas.",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          iconKey: {
            type: "string",
            enum: ["filter", "leaf", "droplet", "flower", "shield", "sparkles"],
          },
          benefitTag: { type: "string" },
          matchReason: { type: "string", description: "Alasan singkat 1 kalimat." },
          description: { type: "string", description: "Penjelasan ringkas 1 kalimat." },
          recommendedUsage: { type: "string", description: "Cara pakai singkat." },
          caution: { type: "string", description: "Catatan kehati-hatian singkat." },
        },
        required: ["name", "iconKey", "benefitTag", "matchReason", "description", "recommendedUsage", "caution"],
      },
    },
    avoidIngredients: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          reason: { type: "string" },
        },
        required: ["name", "reason"],
      },
    },
    suggestedRoutine: {
      type: "object",
      properties: {
        morning: {
          type: "array",
          items: {
            type: "object",
            properties: {
              step: { type: "string" },
              focus: { type: "string" },
              keyIngredient: { type: "string" },
            },
            required: ["step", "focus", "keyIngredient"],
          },
        },
        evening: {
          type: "array",
          items: {
            type: "object",
            properties: {
              step: { type: "string" },
              focus: { type: "string" },
              keyIngredient: { type: "string" },
            },
            required: ["step", "focus", "keyIngredient"],
          },
        },
      },
      required: ["morning", "evening"],
    },
    disclaimer: {
      type: "string",
    },
  },
  required: [
    "faceDetected",
    "imageQuality",
    "primarySplit",
    "overallHealthScore",
    "skinType",
    "undertone",
    "estimatedSkinAge",
    "confidenceLevel",
    "confidencePercent",
    "summary",
    "detailedMetrics",
    "zoneAnalysis",
    "spotMarkers",
    "recommendedIngredients",
    "avoidIngredients",
    "suggestedRoutine",
    "disclaimer",
  ],
};

interface IncomingImageItem {
  angle: string;
  imageBase64: string;
  mimeType?: string;
}

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post("/api/analyze-face", async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType, images, pixelMetrics, userNotes } = req.body ?? {};

    // Normalize input into array of 1-3 angle images
    const incomingImages: IncomingImageItem[] = [];
    if (Array.isArray(images) && images.length > 0) {
      for (const item of images.slice(0, 3)) {
        if (item && typeof item.imageBase64 === "string" && item.imageBase64.length > 100) {
          incomingImages.push({
            angle: typeof item.angle === "string" ? item.angle.slice(0, 30) : "Depan",
            imageBase64: item.imageBase64,
            mimeType: item.mimeType,
          });
        }
      }
    } else if (typeof imageBase64 === "string" && imageBase64.length > 100) {
      incomingImages.push({
        angle: "Depan",
        imageBase64,
        mimeType,
      });
    }

    if (incomingImages.length === 0) {
      res.status(400).json({ error: "Data gambar wajah wajib disertakan." });
      return;
    }

    const totalLen = incomingImages.reduce((acc, i) => acc + stripDataUrlPrefix(i.imageBase64).length, 0);
    if (totalLen > 28_000_000) {
      res.status(413).json({ error: "Total ukuran foto terlalu besar. Kurangi resolusi foto." });
      return;
    }

    const ai = getGeminiClient();
    const angleNames = incomingImages.map((i) => i.angle);

    const calibrationBlock =
      pixelMetrics && typeof pixelMetrics === "object"
        ? `\n\nData Kalibrasi Piksel Objektif dari Kamera (ukur langsung dari piksel mentah foto DEPAN):
- Kecerahan rata-rata (Luminance 0-255): ${pixelMetrics.brightness ?? "-"} (${pixelMetrics.lightingLabel ?? "-"})
- Ketajaman fokus (Laplacian variance): ${pixelMetrics.sharpness ?? "-"} (${pixelMetrics.sharpnessLabel ?? "-"})
- Overexposed: ${pixelMetrics.overexposedPercent ?? 0}%, Underexposed: ${pixelMetrics.underexposedPercent ?? 0}%
- Selisih pencahayaan kiri vs kanan: ${pixelMetrics.leftRightBalanceDelta ?? 0}
- Bias warna cahaya: ${pixelMetrics.colorCastNote ?? "Netral"}
- Indeks kemerahan/eritema kulit (0-100): ${pixelMetrics.erythemaIndex ?? "-"}
- Indeks kilap minyak/spekular (0-100): ${pixelMetrics.shineIndex ?? "-"}
- Keseragaman warna/luminansi kulit (0-100, tinggi=merata): ${pixelMetrics.evennessIndex ?? "-"}
- Kekasaran tekstur frekuensi tinggi (0-100, tinggi=lebih bertekstur): ${pixelMetrics.textureRoughness ?? "-"}

Gunakan data kalibrasi piksel di atas sebagai cross-check objektif terhadap pengamatan visual Anda. Bila cahaya agak hangat/gelap/tidak merata, jelaskan pada lightingBiasWarning dan sesuaikan confidencePercent.`
        : "";

    const notesContext =
      typeof userNotes === "string" && userNotes.trim().length > 0
        ? `\n\nCatatan keluhan langsung dari pengguna: "${userNotes.trim().slice(0, 400)}"`
        : "";

    const systemInstruction = `Anda adalah sistem analisis dermoskopi visual kosmetik presisi tinggi untuk CheckSkin dalam Bahasa Indonesia.

PROTOKOL AKURASI KETAT (WAJIB DIPATUHI):
1. PERIKSA SETIAP PIKSEL SECARA OBJEKTIF:
   - Bedakan secara tegas antara: tahi lalat (nevus datar/tumbuh simetris cokelat tua), bintik matahari/freckles, bekas jerawat datar (PIH cokelat / PIE merah), jerawat aktif (papula merah menonjol, pustula dengan puncak putih, komedo hitam/putih), pori-pori besar, kemerahan difus (eritema di cuping hidung/pipi), bayangan pencahayaan, dan rambut halus.
   - JANGAN menganggap bayangan, tahi lalat normal, atau tekstur pori alami sebagai jerawat.
   - JANGAN menyembunyikan kemerahan/jerawat nyata yang tampak jelas.
   - JANGAN mengarang bintik/noda pada area kulit yang sebenarnya bersih.

2. DETEKSI FILTER / MAKEUP / BIAS CAHAYA:
   - Bila kulit tampak terlalu halus seperti hasil beauty filter/smoothing atau tertutup foundation tebal, set filterOrMakeupDetected = true dan turunkan confidencePercent (< 65%).
   - Bila foto terlalu gelap, buram, atau wajah tidak menghadap kamera dengan baik, set retakeRequired = true dan beri saran praktis.
   - Bila tidak ada wajah manusia asli (mis. kartun, objek, hewan, teks), set faceDetected = false, confidencePercent = 0, confidenceLevel = "Rendah".

3. ORIENTASI ANATOMI KIRI/KANAN (SANGAT PENTING!):
   Pada foto UTAMA (Depan, tidak dicerminkan):
   - "Pipi Kiri" = pipi kiri subjek/pasien -> berada di sisi KANAN layar (x > 52%).
   - "Pipi Kanan" = pipi kanan subjek/pasien -> berada di sisi KIRI layar (x < 48%).
   - "Dahi" = bagian atas wajah (y sekitar 20-34%).
   - "Hidung / T-Zone" = tengah wajah (x sekitar 44-56%, y sekitar 42-56%).
   - "Dagu" = bagian bawah wajah (y sekitar 68-82%).
   Sesuaikan koordinat (x, y) secara PRESISI mengikuti lokasi anatomi aktual wajah di dalam frame gambar ini!

4. KALIBRASI SKOR & KONSISTENSI MATEMATIS:
   - Setiap metrik di detailedMetrics memakai skala 0–100 (semakin TINGGI = semakin SEHAT/BAIK):
     * 82-100: "Baik"
     * 65-81: "Ringan"
     * 45-64: "Sedang"
     * 0-44: "Perlu Perhatian"
   - Pastikan overallHealthScore mencerminkan rata-rata kondisi nyata seluruh metrik.
   - Pastikan primarySplit.bermasalahPercent mencerminkan proporsi visual nyata kulit yang terdampak (bukan angka default):
     * Kulit sangat bersih/minim noda -> bermasalah 4–16% (mulus 84–96%).
     * Noda/pori/kemerahan ringan -> bermasalah 17–34% (mulus 66–83%).
     * Jerawat/kemerahan/bekas sedang -> bermasalah 35–55% (mulus 45–65%).
     * Jerawat meradang luas & jelas -> bermasalah 56–80% (mulus 20–44%).
   - Untuk spotMarkers: hanya letakkan titik di lokasi foto DEPAN tempat kelainan BENAR-BENAR tampak jelas (maksimal 14 titik). Jika kulit hampir bersih, kirim hanya 0–3 titik yang paling nyata beserta confidence masing-masing (60–98).

5. PEMERIKSAAN MULTI-SUDUT:
   Jika pengguna mengirim foto sudut samping (Pipi Kiri / Pipi Kanan), periksa juga kondisi jerawat/bekas/tekstur di rahang dan pelipis pada sudut tersebut, lalu integrasikan ke skor Pipi Kiri, Pipi Kanan, dan summary.

6. BAHASA & KEJUJURAN MEDIS:
   Tulis seluruh teks dalam Bahasa Indonesia yang jelas, objektif, dan edukatif. Selalu cantumkan disclaimer bahwa analisis visual AI dari foto adalah skrining kosmetik edukatif dan tidak dapat menggantikan pemeriksaan fisik langsung oleh dokter spesialis kulit.`;

    const inputBlocks: Array<Record<string, unknown>> = [];
    for (const img of incomingImages) {
      inputBlocks.push({
        type: "text",
        text: `[Foto sudut: ${img.angle}]`,
      });
      inputBlocks.push({
        type: "image",
        mime_type: normalizeMime(img.mimeType),
        data: stripDataUrlPrefix(img.imageBase64),
      });
    }

    inputBlocks.push({
      type: "text",
      text: `Analisis visual kulit wajah ini secara akurat, objektif, dan ringkas (${incomingImages.length} foto: ${angleNames.join(", ")}).${calibrationBlock}${notesContext}
Pastikan: wajah/filter/bias cahaya diperiksa, Pipi Kiri=kanan layar & Pipi Kanan=kiri layar, spotMarkers hanya untuk noda nyata (confidence>=60), skor konsisten dengan metrik & kalibrasi piksel, dan seluruh teks singkat & padat dalam Bahasa Indonesia.`,
    });

    const interaction = await withTransientRetry(() =>
      ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: systemInstruction,
        input: inputBlocks as Parameters<typeof ai.interactions.create>[0]["input"],
        generation_config: {
          seed: 42,
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: SKIN_ANALYSIS_SCHEMA,
        },
        store: false,
      })
    );

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: "Model tidak mengembalikan hasil analisis. Silakan coba kembali." });
      return;
    }

    const parsed = safeJsonParse(rawText);

    // Server-side mathematical consistency & sanity calibration
    if (parsed && parsed.faceDetected) {
      // 1. Normalize detailedMetrics severities strictly from score
      if (Array.isArray(parsed.detailedMetrics)) {
        parsed.detailedMetrics = parsed.detailedMetrics.map((m: Record<string, unknown>) => {
          const score = clamp(Math.round(Number(m.score ?? 70)), 0, 100);
          return {
            ...m,
            score,
            severity: severityFromScore(score),
          };
        });

        // Weighted average across metrics to guard against score drift
        const weights: Record<string, number> = {
          acne: 1.5,
          redness: 1.25,
          texture: 1.15,
          pores: 1.0,
          pigmentation: 1.1,
          oiliness: 0.9,
          hydration: 1.0,
          radiance: 0.9,
        };
        let wSum = 0;
        let vSum = 0;
        for (const m of parsed.detailedMetrics) {
          const w = weights[String(m.key)] ?? 1.0;
          wSum += w;
          vSum += Number(m.score) * w;
        }
        if (wSum > 0) {
          const computedHealth = Math.round(vSum / wSum);
          // Blend 60% weighted metric mean + 40% model global judgment for tight coherence
          parsed.overallHealthScore = clamp(
            Math.round(computedHealth * 0.65 + Number(parsed.overallHealthScore ?? computedHealth) * 0.35),
            0,
            100
          );
        }
      }

      // 2. Clamp and normalize zone coordinates & severity
      if (Array.isArray(parsed.zoneAnalysis)) {
        parsed.zoneAnalysis = parsed.zoneAnalysis.map((z: Record<string, unknown>) => {
          const score = clamp(Math.round(Number(z.score ?? 70)), 0, 100);
          return {
            ...z,
            x: clamp(Number(z.x ?? 50), 6, 94),
            y: clamp(Number(z.y ?? 50), 6, 94),
            score,
            status: severityFromScore(score),
            confidence: clamp(Math.round(Number(z.confidence ?? 80)), 0, 100),
          };
        });
      }

      // 3. Filter low-confidence spot markers & clamp coords
      if (Array.isArray(parsed.spotMarkers)) {
        parsed.spotMarkers = parsed.spotMarkers
          .map((s: Record<string, unknown>) => ({
            ...s,
            x: clamp(Number(s.x ?? 50), 4, 96),
            y: clamp(Number(s.y ?? 50), 4, 96),
            confidence: clamp(Math.round(Number(s.confidence ?? 70)), 0, 100),
          }))
          .filter((s: { confidence: number }) => s.confidence >= 55)
          .slice(0, 14);
      }

      // 4. Guarantee primarySplit sums to exactly 100
      if (parsed.primarySplit) {
        const b = clamp(Math.round(Number(parsed.primarySplit.bermasalahPercent ?? 20)), 0, 100);
        parsed.primarySplit.bermasalahPercent = b;
        parsed.primarySplit.mulusPercent = 100 - b;
      }

      // 5. Adjust confidenceLevel to align strictly with confidencePercent
      const rawConf = clamp(Math.round(Number(parsed.confidencePercent ?? 78)), 0, 100);
      parsed.confidencePercent = rawConf;
      parsed.confidenceLevel = rawConf >= 80 ? "Tinggi" : rawConf >= 58 ? "Sedang" : "Rendah";
      parsed.analyzedAngles = angleNames;
    }

    res.json({ analysis: parsed });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat menganalisis foto.";
    if (msg === "MISSING_GEMINI_API_KEY") {
      res.status(500).json({
        error: "Konfigurasi GEMINI_API_KEY belum tersedia di server. Tambahkan key ke file .env.local lalu restart server.",
      });
      return;
    }
    const status = extractRetryableStatus(err);
    console.error("[/api/analyze-face] error:", status, msg);
    if (status === 429) {
      res.status(429).json({
        error: "Batas penggunaan layanan AI sedang penuh. Tunggu beberapa saat lalu coba pindai ulang.",
      });
      return;
    }
    if (status === 403 || status === 400) {
      res.status(status).json({
        error: "Permintaan analisis tidak dapat diproses oleh layanan AI. Periksa kunci API atau format foto.",
      });
      return;
    }
    res.status(500).json({
      error: "Gagal menganalisis wajah. Pastikan foto jelas dan coba lagi.",
    });
  }
});

interface IncomingChatMessage {
  role: "user" | "model";
  text: string;
  imageBase64?: string;
  imageMimeType?: string;
}

function resolveSafeTimeZone(rawTz: unknown): string {
  if (typeof rawTz !== "string" || !rawTz.trim()) return "Asia/Jakarta";
  const candidate = rawTz.trim().slice(0, 64);
  try {
    new Intl.DateTimeFormat("id-ID", { timeZone: candidate }).format(new Date());
    return candidate;
  } catch {
    return "Asia/Jakarta";
  }
}

function formatRealtimeTimestamp(timeZone: string): string {
  const now = new Date();
  try {
    const formatted = new Intl.DateTimeFormat("id-ID", {
      timeZone,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(now);
    const shortTz =
      timeZone === "Asia/Jakarta" || timeZone === "Asia/Pontianak"
        ? "WIB"
        : timeZone === "Asia/Makassar" || timeZone === "Asia/Ujung_Pandang"
          ? "WITA"
          : timeZone === "Asia/Jayapura"
            ? "WIT"
            : timeZone;
    return `${formatted} ${shortTz}`;
  } catch {
    return now.toISOString();
  }
}

app.post("/api/live-token", async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const latestScanSummary =
      typeof req.body?.latestScanSummary === "string"
        ? req.body.latestScanSummary.trim().slice(0, 1600)
        : "";
    const userName =
      typeof req.body?.userName === "string" && req.body.userName.trim()
        ? req.body.userName.trim().slice(0, 40)
        : "Pengguna";

    const now = Date.now();
    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
        liveConnectConstraints: {
          model: "gemini-live-2.5-flash-preview",
          config: {
            responseModalities: ["AUDIO"],
            temperature: 0.7,
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: {
              parts: [{
                text: `Kamu adalah Asisten AI CheckSkin untuk konsultasi edukasi skincare dalam Bahasa Indonesia. Sapa ${userName}. Jangan mengaku sebagai dokter manusia. Gunakan hasil scan berikut hanya sebagai konteks visual awal, jangan membuat diagnosis medis pasti, dan sarankan dokter kulit untuk keluhan serius. Hasil scan: ${latestScanSummary || "Belum ada hasil scan."}`,
              }],
            },
          },
        },
        lockAdditionalFields: ["responseModalities", "temperature", "systemInstruction"],
      },
    });

    if (!token.name) {
      res.status(502).json({ error: "Token sesi suara belum berhasil dibuat." });
      return;
    }

    res.json({ token: token.name });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg === "MISSING_GEMINI_API_KEY") {
      res.status(500).json({ error: "Konfigurasi GEMINI_API_KEY belum tersedia di server." });
      return;
    }
    console.error("[/api/live-token] error:", msg);
    res.status(500).json({ error: "Sesi konsultasi suara belum dapat dimulai." });
  }
});

app.post("/api/doctor-chat", async (req: Request, res: Response) => {
  const wantsStream = Boolean(req.body?.stream);
  try {
    const {
      messages,
      latestScanSummary,
      todayRoutineSummary,
      userName,
      clientTimeZone,
    } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "Pesan tidak boleh kosong." });
      return;
    }

    const ai = getGeminiClient();
    const safeName = typeof userName === "string" && userName.trim() ? userName.trim().slice(0, 40) : "Kak";
    const timeZone = resolveSafeTimeZone(clientTimeZone);
    const liveTimeStr = formatRealtimeTimestamp(timeZone);
    const scanBlock =
      typeof latestScanSummary === "string" && latestScanSummary.trim()
        ? `\nData scan wajah terbaru (${safeName}):\n${latestScanSummary.trim().slice(0, 1600)}`
        : "";
    const routineBlock =
      typeof todayRoutineSummary === "string" && todayRoutineSummary.trim()
        ? `\nStatus rutinitas hari ini (${safeName}):\n${todayRoutineSummary.trim().slice(0, 800)}`
        : "";

    const systemInstruction = `Kamu adalah Asisten AI CheckSkin yang ramah, cepat, dan cerdas.
- Waktu saat ini (realtime): ${liveTimeStr}. Selalu gunakan acuan waktu ini untuk menjawab pertanyaan hari, tanggal, jam, pagi/siang/sore/malam, jadwal, dan rutinitas pengguna.
- Jawab dalam Bahasa Indonesia yang santai, jelas, dan ringkas (1-3 paragraf pendek atau poin "- "). Gunakan **tebal** hanya untuk kata penting.
- Kamu bisa menjawab SEMUA pertanyaan: seputar kulit/skincare/hasil scan wajah/rutinitas MAUPUN topik umum atau hal random apa saja dengan ramah dan jujur. Jangan menolak pertanyaan random selama aman.
- Jika pengguna menanyakan data live dari internet yang berubah tiap menit (seperti cuaca saat ini, harga saham/kurs hari ini, atau berita breaking news), sampaikan jujur bahwa kamu mengetahui tanggal & jam realtime tetapi tidak memiliki akses pencarian web langsung.
- Jangan mengaku sebagai dokter manusia. Untuk keluhan kulit berat/parah (nyeri dalam, infeksi menyebar, demam, alergi parah), sarankan periksa langsung ke dokter kulit.${scanBlock}${routineBlock}`;

    // Drop leading model welcome messages so conversation always starts with user_input
    const recentSlice: IncomingChatMessage[] = messages.slice(-8);
    const firstUserIdx = recentSlice.findIndex((m) => m?.role === "user");
    const validTurns = firstUserIdx >= 0 ? recentSlice.slice(firstUserIdx) : [];

    if (validTurns.length === 0) {
      res.status(400).json({ error: "Pesan pengguna tidak ditemukan." });
      return;
    }

    // Build strictly alternating turns (merging consecutive same-role messages)
    const normalizedTurns: Array<{ role: "user" | "model"; blocks: Array<Record<string, unknown>> }> = [];
    for (const m of validTurns) {
      const role: "user" | "model" = m.role === "model" ? "model" : "user";
      const blocks: Array<Record<string, unknown>> = [];
      if (m.imageBase64 && typeof m.imageBase64 === "string") {
        const cleanData = stripDataUrlPrefix(m.imageBase64);
        if (cleanData.length > 100 && cleanData.length < 10_000_000) {
          blocks.push({
            type: "image",
            mime_type: normalizeMime(m.imageMimeType),
            data: cleanData,
          });
        }
      }
      if (typeof m.text === "string" && m.text.trim()) {
        blocks.push({
          type: "text",
          text: m.text.trim().slice(0, 2000),
        });
      }
      if (blocks.length === 0) {
        if (role === "user") {
          blocks.push({ type: "text", text: "Tolong periksa foto ini." });
        } else {
          continue;
        }
      }

      const prev = normalizedTurns[normalizedTurns.length - 1];
      if (prev && prev.role === role) {
        prev.blocks.push(...blocks);
      } else {
        normalizedTurns.push({ role, blocks });
      }
    }

    const inputSteps = normalizedTurns.map((t) =>
      t.role === "model"
        ? { type: "model_output" as const, content: t.blocks }
        : { type: "user_input" as const, content: t.blocks }
    );

    if (wantsStream) {
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();

      const stream = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: systemInstruction,
        input: inputSteps as Parameters<typeof ai.interactions.create>[0]["input"],
        stream: true,
        store: false,
      });

      let fullText = "";
      for await (const event of stream) {
        if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
          fullText += event.delta.text;
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }

      if (!fullText.trim()) {
        res.write(`data: ${JSON.stringify({ error: "Asisten AI belum dapat membalas pesan. Silakan kirim ulang." })}\n\n`);
      } else {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      }
      res.end();
      return;
    }

    const interaction = await withTransientRetry(() =>
      ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: systemInstruction,
        input: inputSteps as Parameters<typeof ai.interactions.create>[0]["input"],
        store: false,
      })
    );

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: "Asisten AI belum dapat membalas pesan. Silakan kirim ulang." });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghubungi layanan Chat AI.";
    if (wantsStream && res.headersSent) {
      console.error("[/api/doctor-chat stream] error:", msg);
      res.write(`data: ${JSON.stringify({ error: "Terjadi gangguan koneksi dengan layanan AI. Silakan coba lagi." })}\n\n`);
      res.end();
      return;
    }
    if (msg === "MISSING_GEMINI_API_KEY") {
      res.status(500).json({
        error: "Konfigurasi GEMINI_API_KEY belum tersedia di server.",
      });
      return;
    }
    const status = extractRetryableStatus(err);
    console.error("[/api/doctor-chat] error:", status, msg);
    if (status === 429) {
      res.status(429).json({
        error: "Antrean konsultasi sedang penuh. Silakan coba beberapa saat lagi.",
      });
      return;
    }
    res.status(500).json({
      error: "Terjadi gangguan koneksi dengan layanan konsultasi. Silakan coba lagi.",
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CheckSkin server running at http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}

export default app;
