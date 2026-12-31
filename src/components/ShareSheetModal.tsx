import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  Link2,
  MessageCircle,
  Share2,
  X,
} from "lucide-react";
import type { Article, SkinAnalysisResult } from "../types";

interface ShareSheetModalProps {
  open: boolean;
  onClose: () => void;
  scanResult?: SkinAnalysisResult | null;
  article?: Article | null;
  onNotify?: (msg: string) => void;
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);

  const usedWords = lines.join(" ").split(/\s+/).filter(Boolean).length;
  if (usedWords < words.length && lines.length > 0) {
    lines[lines.length - 1] = lines[lines.length - 1].replace(/[.,;:\s]*$/, "") + "...";
  }
  return lines.slice(0, maxLines);
}

function buildStoryCardDataUrl(
  shareUrl: string,
  scanResult?: SkinAnalysisResult | null,
  article?: Article | null
): string {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#1E2023");
  bg.addColorStop(0.55, "#262329");
  bg.addColorStop(1, "#3A1E24");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative coral glow top right
  const glow = ctx.createRadialGradient(W * 0.85, H * 0.16, 40, W * 0.85, H * 0.16, 520);
  glow.addColorStop(0, "rgba(242, 72, 79, 0.35)");
  glow.addColorStop(1, "rgba(242, 72, 79, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Brand emblem (minimal lotus petals)
  const cx = 140;
  const cy = 195;
  ctx.save();
  drawRoundedRect(ctx, cx - 50, cy - 50, 100, 100, 28);
  ctx.fillStyle = "#F2484F";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 13, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx - 17, cy + 7, 10, 23, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 17, cy + 7, 10, 23, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 56px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("CheckSkin", 216, 212);

  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = "500 32px 'DM Sans', system-ui, sans-serif";
  ctx.fillText("Analisis Kulit Wajah AI", 92, 316);

  // Main surface card
  drawRoundedRect(ctx, 84, 390, W - 168, 1140, 48);
  ctx.fillStyle = "rgba(255, 255, 255, 0.97)";
  ctx.fill();

  const innerX = 148;
  const innerW = W - 296;

  if (scanResult) {
    ctx.fillStyle = "#F2484F";
    ctx.font = "700 28px 'DM Sans', system-ui, sans-serif";
    ctx.fillText("RINGKASAN HASIL PINDAI", innerX, 492);

    // Big Score
    ctx.fillStyle = "#18181B";
    ctx.font = "800 184px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(String(scanResult.overallHealthScore), innerX, 682);

    const scoreW = ctx.measureText(String(scanResult.overallHealthScore)).width;
    ctx.fillStyle = "#71717A";
    ctx.font = "600 44px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("/ 100", innerX + scoreW + 18, 670);

    ctx.fillStyle = "#52525B";
    ctx.font = "500 34px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(`Skor Kondisi Kulit  ·  Tipe ${scanResult.skinType}`, innerX, 742);

    // Divider bar
    const mulus = Math.max(0, Math.min(100, scanResult.primarySplit?.mulusPercent ?? 70));
    const barY = 812;
    drawRoundedRect(ctx, innerX, barY, innerW, 28, 14);
    ctx.fillStyle = "#FEE2E2";
    ctx.fill();
    drawRoundedRect(ctx, innerX, barY, Math.max(28, (innerW * mulus) / 100), 28, 14);
    ctx.fillStyle = "#F2484F";
    ctx.fill();

    ctx.fillStyle = "#18181B";
    ctx.font = "700 30px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(`${mulus}% Tampak Mulus`, innerX, barY + 72);

    ctx.textAlign = "right";
    ctx.fillStyle = "#71717A";
    ctx.font = "600 30px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(
      `${100 - mulus}% Perlu Perhatian`,
      innerX + innerW,
      barY + 72
    );
    ctx.textAlign = "left";

    // Summary
    ctx.fillStyle = "#27272A";
    ctx.font = "500 34px 'DM Sans', system-ui, sans-serif";
    const summaryLines = wrapTextLines(ctx, scanResult.summary || "", innerW, 3);
    summaryLines.forEach((line, idx) => {
      ctx.fillText(line, innerX, 976 + idx * 48);
    });

    // Top ingredients
    ctx.fillStyle = "#71717A";
    ctx.font = "700 26px 'DM Sans', system-ui, sans-serif";
    ctx.fillText("REKOMENDASI BAHAN UTAMA", innerX, 1188);

    const ingredients = (scanResult.recommendedIngredients || []).slice(0, 3);
    ingredients.forEach((ing, idx) => {
      const cardY = 1222 + idx * 88;
      drawRoundedRect(ctx, innerX, cardY, innerW, 68, 20);
      ctx.fillStyle = "#F8F8FA";
      ctx.fill();
      ctx.fillStyle = "#F2484F";
      ctx.beginPath();
      ctx.arc(innerX + 34, cardY + 34, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#18181B";
      ctx.font = "700 30px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(ing.name, innerX + 62, cardY + 44);
    });
  } else if (article) {
    ctx.fillStyle = "#F2484F";
    ctx.font = "700 28px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(
      `ARTIKEL · ${article.category.toUpperCase()}`,
      innerX,
      502
    );

    ctx.fillStyle = "#18181B";
    ctx.font = "800 62px 'Plus Jakarta Sans', system-ui, sans-serif";
    const titleLines = wrapTextLines(ctx, article.title, innerW, 4);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, innerX, 608 + idx * 78);
    });

    const afterTitleY = 608 + titleLines.length * 78 + 38;
    ctx.fillStyle = "#52525B";
    ctx.font = "500 34px 'DM Sans', system-ui, sans-serif";
    const excerptLines = wrapTextLines(ctx, article.excerpt, innerW, 4);
    excerptLines.forEach((line, idx) => {
      ctx.fillText(line, innerX, afterTitleY + idx * 50);
    });

    // Source badge card at bottom of white surface
    drawRoundedRect(ctx, innerX, 1270, innerW, 170, 28);
    ctx.fillStyle = "#F8F8FA";
    ctx.fill();

    ctx.fillStyle = "#71717A";
    ctx.font = "700 24px 'DM Sans', system-ui, sans-serif";
    ctx.fillText("SUMBER REFERENSI", innerX + 40, 1332);

    ctx.fillStyle = "#18181B";
    ctx.font = "800 40px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(`${article.sourceName}`, innerX + 40, 1392);

    ctx.textAlign = "right";
    ctx.fillStyle = "#F2484F";
    ctx.font = "600 28px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(article.readTime, innerX + innerW - 40, 1390);
    ctx.textAlign = "left";
  } else {
    ctx.fillStyle = "#F2484F";
    ctx.font = "700 28px 'DM Sans', system-ui, sans-serif";
    ctx.fillText("COBA SEKARANG GRATIS", innerX, 502);

    ctx.fillStyle = "#18181B";
    ctx.font = "800 72px 'Plus Jakarta Sans', system-ui, sans-serif";
    const titleLines = wrapTextLines(
      ctx,
      "Cek kondisi kulit wajahmu dalam hitungan detik.",
      innerW,
      3
    );
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, innerX, 616 + idx * 88);
    });

    ctx.fillStyle = "#52525B";
    ctx.font = "500 34px 'DM Sans', system-ui, sans-serif";
    const descLines = wrapTextLines(
      ctx,
      "Pindai wajah per zona, catat rutinitas skincare harian, dan konsultasi lewat Chat AI kapan saja.",
      innerW,
      3
    );
    descLines.forEach((line, idx) => {
      ctx.fillText(line, innerX, 916 + idx * 48);
    });

    const features = [
      "Analisis cepat & pemetaan 5 zona wajah",
      "Rekomendasi kandungan & rutinitas pagi/malam",
      "Chat AI edukasi skincare 24 jam",
      "Bisa dipakai sebagai Tamu atau Login Google",
    ];
    features.forEach((feat, idx) => {
      const y = 1138 + idx * 82;
      drawRoundedRect(ctx, innerX, y, innerW, 64, 18);
      ctx.fillStyle = "#F8F8FA";
      ctx.fill();
      ctx.fillStyle = "#F2484F";
      ctx.beginPath();
      ctx.arc(innerX + 34, y + 32, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#18181B";
      ctx.font = "600 29px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(feat, innerX + 60, y + 42);
    });
  }

  // Footer CTA
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "500 30px 'DM Sans', system-ui, sans-serif";
  ctx.fillText("Coba langsung melalui tautan berikut", W / 2, 1656);

  const cleanHost = shareUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const displayUrl = cleanHost.length > 42 ? `${cleanHost.slice(0, 42)}...` : cleanHost;
  drawRoundedRect(ctx, 110, 1694, W - 220, 88, 44);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "600 30px 'JetBrains Mono', monospace";
  ctx.fillText(displayUrl, W / 2, 1750);

  return canvas.toDataURL("image/png");
}

function dataUrlToFile(dataUrl: string, filename: string): File | null {
  try {
    const [head, body] = dataUrl.split(",");
    const mime = head.match(/:(.*?);/)?.[1] || "image/png";
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], filename, { type: mime });
  } catch {
    return null;
  }
}

export function ShareSheetModal({
  open,
  onClose,
  scanResult,
  article,
  onNotify,
}: ShareSheetModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [storyReadyHint, setStoryReadyHint] = useState(false);
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string>("");

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    const base = `${window.location.origin}${window.location.pathname}`;
    if (article) {
      return `${base}?article=${encodeURIComponent(article.id)}`;
    }
    return base;
  }, [open, article]);

  const shareText = useMemo(() => {
    if (scanResult) {
      const topIng = (scanResult.recommendedIngredients || [])
        .slice(0, 3)
        .map((i) => i.name)
        .join(", ");
      return [
        `Aku baru cek kondisi kulit wajah pakai CheckSkin!`,
        `Skor kesehatan kulit: ${scanResult.overallHealthScore}/100 (Tipe ${scanResult.skinType}).`,
        topIng ? `Rekomendasi bahan utama: ${topIng}.` : "",
        `Cobain juga di sini: ${shareUrl}`,
      ]
        .filter(Boolean)
        .join("\n");
    }
    if (article) {
      return [
        `${article.title}`,
        article.excerpt,
        `Sumber: ${article.sourceName} (${article.sourceUrl})`,
        `Baca di CheckSkin: ${shareUrl}`,
      ].join("\n\n");
    }
    return `Yuk cek kondisi kulit wajahmu pakai CheckSkin! Analisis cepat per zona, rutinitas skincare harian, dan Chat AI edukasi skincare.\n${shareUrl}`;
  }, [scanResult, article, shareUrl]);

  const whatsappHref = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(shareText)}`,
    [shareText]
  );

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    if (!open) return;
    setCopiedLink(false);
    setCopiedCaption(false);
    setStoryReadyHint(false);
    const dataUrl = buildStoryCardDataUrl(shareUrl, scanResult, article);
    setCardPreviewUrl(dataUrl);
  }, [open, shareUrl, scanResult, article]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopyLink = async () => {
    const ok = await copyTextSafely(shareUrl);
    if (ok) {
      setCopiedLink(true);
      onNotify?.("Tautan berhasil disalin");
      window.setTimeout(() => setCopiedLink(false), 2400);
    } else {
      onNotify?.("Gagal menyalin tautan");
    }
  };

  const handleCopyCaption = async () => {
    const ok = await copyTextSafely(shareText);
    if (ok) {
      setCopiedCaption(true);
      onNotify?.("Caption berhasil disalin");
      window.setTimeout(() => setCopiedCaption(false), 2400);
    } else {
      onNotify?.("Gagal menyalin caption");
    }
  };

  const handleDownloadStory = () => {
    if (!cardPreviewUrl) return;
    const a = document.createElement("a");
    a.href = cardPreviewUrl;
    a.download = scanResult
      ? `checkskin-skor-${scanResult.overallHealthScore}.png`
      : article
        ? `checkskin-${article.id}.png`
        : "checkskin-story.png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setStoryReadyHint(true);
    copyTextSafely(shareText).catch(() => {});
    onNotify?.("Gambar Story diunduh & caption disalin");
  };

  const handleInstagramShare = async () => {
    if (!cardPreviewUrl) return;
    const file = dataUrlToFile(
      cardPreviewUrl,
      scanResult
        ? `checkskin-skor-${scanResult.overallHealthScore}.png`
        : article
          ? `checkskin-${article.id}.png`
          : "checkskin-story.png"
    );
    if (
      file &&
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      navigator.canShare?.({ files: [file] })
    ) {
      try {
        await navigator.share({
          files: [file],
          title: article ? article.title : "CheckSkin",
          text: shareText,
        });
        return;
      } catch {
        // User canceled or unsupported target; fall through to download
      }
    }
    handleDownloadStory();
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) {
      await handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: article ? article.title : "CheckSkin — Analisis Kulit Wajah AI",
        text: scanResult
          ? `Skor kesehatan kulitku ${scanResult.overallHealthScore}/100 (Tipe ${scanResult.skinType}) di CheckSkin!`
          : article
            ? `${article.title} (Sumber: ${article.sourceName})`
            : "Analisis kondisi kulit wajah AI & rutinitas skincare harian.",
        url: shareUrl,
      });
    } catch {
      // Dismissed by user
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bagikan CheckSkin"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
          <div>
            <h2 className="text-base font-bold text-zinc-900">
              {scanResult
                ? "Bagikan Hasil Analisis"
                : article
                  ? "Bagikan Artikel"
                  : "Bagikan CheckSkin"}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {scanResult
                ? "Foto wajah asli tidak disertakan agar privasi tetap aman."
                : article
                  ? `Sumber terverifikasi: ${article.sourceName}`
                  : "Ajak teman lewat WhatsApp, Instagram, atau tautan langsung."}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-500"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 space-y-5">
          {/* Preview + Quick Channels */}
          <div className="flex items-center gap-4">
            {cardPreviewUrl && (
              <div className="w-24 aspect-[9/16] rounded-xl overflow-hidden border border-zinc-200 shadow-sm shrink-0 bg-zinc-900">
                <img
                  src={cardPreviewUrl}
                  alt="Pratinjau kartu Instagram Story CheckSkin"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="flex-1 space-y-2.5 min-w-0">
              {/* WhatsApp */}
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#25D366] hover:bg-[#1EBE5B] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Bagikan ke WhatsApp</span>
              </a>

              {/* Instagram Story */}
              <button
                onClick={handleInstagramShare}
                className="w-full min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:opacity-95 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-opacity"
              >
                <Instagram className="w-4 h-4 shrink-0" />
                <span>Instagram Story</span>
              </button>

              {/* Download Story PNG */}
              <button
                onClick={handleDownloadStory}
                className="w-full min-h-[42px] px-4 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Unduh Gambar Story (PNG)</span>
              </button>
            </div>
          </div>

          {storyReadyHint && (
            <div className="rounded-xl bg-[#FDECEE] border border-[#F9B8BC] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-[#9F1D24]">
              <span>Gambar diunduh &amp; caption disalin. Siap unggah ke IG Story!</span>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold whitespace-nowrap hover:underline"
              >
                <span>Buka IG</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {/* Share Link Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-[#F2484F]" />
              <span>Tautan Langsung</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-mono text-zinc-700 focus:outline-none focus:ring-2 focus:ring-[#F2484F]/30"
              />
              <button
                onClick={handleCopyLink}
                className={`h-11 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                  copiedLink
                    ? "bg-emerald-600 text-white"
                    : "bg-zinc-900 hover:bg-zinc-800 text-white"
                }`}
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Caption & Native Share */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={handleCopyCaption}
              className="min-h-[42px] px-4 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {copiedCaption ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Caption Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Caption</span>
                </>
              )}
            </button>

            {canNativeShare ? (
              <button
                onClick={handleNativeShare}
                className="min-h-[42px] px-4 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Aplikasi Lainnya</span>
              </button>
            ) : (
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-4 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>Buka Instagram</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
