import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Camera,
  CheckCheck,
  ExternalLink,
  ImagePlus,
  RotateCcw,
  Send,
  X,
  Video,
} from "lucide-react";
import type { ChatMessage, ChatMessageSource, SavedScanRecord } from "../types";
import { CheckSkinLogo } from "./BrandMark";

const LiveConsultationModal = lazy(() =>
  import("./LiveConsultationModal").then((module) => ({ default: module.LiveConsultationModal })),
);

interface DoctorChatViewProps {
  userName: string;
  latestScan: SavedScanRecord | null;
  todayRoutineSummary?: string;
  timeZone: string;
  messages: ChatMessage[];
  onMessagesChange: (messages: ChatMessage[]) => void;
  onMessageCreated?: (message: ChatMessage) => void;
  onBack: () => void;
}

const QUICK_PROMPTS = [
  "Bagaimana cara menghilangkan jerawat dengan aman?",
  "Apakah hasil scan wajah saya butuh bahan aktif tertentu?",
  "Urutan skincare pagi dan malam yang tepat untuk saya?",
  "Kandungan apa saja yang tidak boleh dipakai bersamaan?",
];

function nowTimeLabel(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function buildScanSummaryText(scan: SavedScanRecord | null): string {
  if (!scan) return "";
  const a = scan.analysis;
  const zones = a.zoneAnalysis
    .filter((z) => z.visible)
    .map((z) => `${z.zone}: ${z.score}/100 (${z.primaryConcern})`)
    .join("; ");
  const ings = a.recommendedIngredients.map((i) => i.name).join(", ");
  return [
    `Skor kesehatan: ${a.overallHealthScore}/100`,
    `Kondisi utama: ${a.primarySplit.bermasalahPercent}% ${a.primarySplit.dominantLabel} vs ${a.primarySplit.mulusPercent}% Mulus`,
    `Jenis kulit: ${a.skinType}, Usia visual kulit: ${a.estimatedSkinAge} th`,
    `Zona wajah: ${zones}`,
    `Rekomendasi bahan: ${ings}`,
    `Ringkasan: ${a.summary}`,
  ].join("\n");
}

function compressChatImage(file: File): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 768;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve({
          dataUrl: canvas.toDataURL("image/jpeg", 0.78),
          mimeType: "image/jpeg",
        });
      };
      img.onerror = () => reject(new Error("Gambar tidak dapat dibaca."));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-zinc-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function FormattedAiMessage({ text }: { text: string }) {
  const lines = text.split("\n");
  const elements: ReactNode[] = [];
  let listBuffer: Array<{ ordered: boolean; content: string }> = [];

  const flushList = (keyPrefix: string) => {
    if (listBuffer.length === 0) return;
    const isOrdered = listBuffer[0].ordered;
    const items = listBuffer.map((item, idx) => (
      <li key={idx} className="leading-relaxed">
        {renderInlineBold(item.content)}
      </li>
    ));
    elements.push(
      isOrdered ? (
        <ol key={`${keyPrefix}-ol`} className="list-decimal pl-5 space-y-1">
          {items}
        </ol>
      ) : (
        <ul key={`${keyPrefix}-ul`} className="list-disc pl-5 space-y-1">
          {items}
        </ul>
      )
    );
    listBuffer = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`b-${idx}`);
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)/);
    const numMatch = line.match(/^\d+\.\s+(.+)/);

    if (bulletMatch) {
      if (listBuffer.length > 0 && listBuffer[0].ordered) flushList(`sw-${idx}`);
      listBuffer.push({ ordered: false, content: bulletMatch[1] });
    } else if (numMatch) {
      if (listBuffer.length > 0 && !listBuffer[0].ordered) flushList(`sw-${idx}`);
      listBuffer.push({ ordered: true, content: numMatch[1] });
    } else {
      flushList(`p-${idx}`);
      elements.push(
        <p key={`p-${idx}`} className="leading-relaxed">
          {renderInlineBold(line)}
        </p>
      );
    }
  });
  flushList("end");

  return <div className="space-y-2">{elements}</div>;
}

function AiAvatar({ size = 32 }: { size?: number }) {
  return (
    <div
      className="rounded-full bg-[#FDECEE] border border-[#F9B8BC] flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <CheckSkinLogo size={Math.round(size * 0.62)} />
    </div>
  );
}

export function DoctorChatView({
  userName,
  latestScan,
  todayRoutineSummary,
  timeZone,
  messages,
  onMessagesChange,
  onMessageCreated,
  onBack,
}: DoctorChatViewProps) {
  const [inputText, setInputText] = useState("");
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    mimeType: string;
  } | null>(null);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveConsultationOpen, setLiveConsultationOpen] = useState(false);
  const [lastFailedPayload, setLastFailedPayload] = useState<{
    messages: ChatMessage[];
    attach?: { dataUrl: string; mimeType: string } | null;
  } | null>(null);
  const [shareScanContext, setShareScanContext] = useState(Boolean(latestScan));

  const endRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setShareScanContext(Boolean(latestScan));
  }, [latestScan?.id]);

  useEffect(() => {
    if (messages.length === 0) {
      onMessagesChange([
        {
          id: `msg-welcome-${Date.now()}`,
          role: "model",
          text: latestScan
            ? `Halo ${userName}! Saya Asisten AI CheckSkin. Saya sudah membaca ringkasan hasil pindai wajah terbaru Anda (${latestScan.analysis.primarySplit.bermasalahPercent}% ${latestScan.analysis.primarySplit.dominantLabel}, jenis kulit ${latestScan.analysis.skinType}). Ada pertanyaan tentang hasil scan atau skincare Anda?`
            : `Halo ${userName}! Saya Asisten AI CheckSkin. Ada pertanyaan seputar kondisi kulit wajah, kandungan bahan, atau rutinitas skincare Anda hari ini?`,
          time: nowTimeLabel(),
        },
      ]);
    }
  }, [messages.length, latestScan, userName, onMessagesChange]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const handleAttachFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Pilih file gambar berformat JPG, PNG, atau WebP.");
      return;
    }
    try {
      const compressed = await compressChatImage(file);
      setAttachedImage(compressed);
      setErrorMsg(null);
    } catch {
      setErrorMsg("Gagal memproses foto lampiran. Coba pilih foto lain.");
    }
  };

  const requestAiReply = async (
    historyToSend: ChatMessage[],
    attach?: { dataUrl: string; mimeType: string } | null
  ) => {
    setErrorMsg(null);
    setLastFailedPayload(null);
    setSending(true);

    try {
      const apiMessages = historyToSend.map((m, i) => ({
        role: m.role,
        text: m.text,
        imageBase64:
          i === historyToSend.length - 1 && attach ? attach.dataUrl : undefined,
        imageMimeType:
          i === historyToSend.length - 1 && attach ? attach.mimeType : undefined,
      }));

      const res = await fetch("/api/doctor-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          latestScanSummary: shareScanContext
            ? buildScanSummaryText(latestScan)
            : "",
          todayRoutineSummary: todayRoutineSummary || "",
          clientTimeZone: timeZone,
          userName,
          stream: true,
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!res.ok) {
        const errPayload = await res.json().catch(() => null);
        throw new Error(errPayload?.error || "Gagal menerima balasan AI.");
      }

      if (contentType.includes("text/event-stream") && res.body) {
        const aiMsgId = `msg-ai-${Date.now()}`;
        const aiTime = nowTimeLabel();
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let streamedText = "";
        let streamedSources: ChatMessageSource[] = [];

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split("\n\n");
          buffer = frames.pop() || "";

          for (const frame of frames) {
            const line = frame.trim();
            if (!line.startsWith("data:")) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            const evt = JSON.parse(jsonStr) as {
              delta?: string;
              sources?: ChatMessageSource[];
              error?: string;
              done?: boolean;
            };
            if (evt.error) {
              throw new Error(evt.error);
            }
            if (Array.isArray(evt.sources) && evt.sources.length > 0) {
              streamedSources = evt.sources;
            }
            if (evt.delta) {
              streamedText += evt.delta;
              setSending(false);
              onMessagesChange([
                ...historyToSend,
                { id: aiMsgId, role: "model", text: streamedText, time: aiTime },
              ]);
            }
          }
        }

        const finalText = streamedText.trim();
        if (!finalText) {
          throw new Error("Asisten AI belum dapat membalas pesan. Silakan kirim ulang.");
        }
        const finalAiMessage: ChatMessage = {
          id: aiMsgId,
          role: "model",
          text: finalText,
          time: aiTime,
          sources: streamedSources.length > 0 ? streamedSources : undefined,
        };
        onMessagesChange([...historyToSend, finalAiMessage]);
        onMessageCreated?.(finalAiMessage);
      } else {
        const payload = await res.json();
        const aiMessage: ChatMessage = {
          id: `msg-ai-${Date.now()}`,
          role: "model",
          text: payload.reply,
          time: nowTimeLabel(),
          sources:
            Array.isArray(payload.sources) && payload.sources.length > 0
              ? payload.sources
              : undefined,
        };
        onMessagesChange([...historyToSend, aiMessage]);
        onMessageCreated?.(aiMessage);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi gangguan koneksi."
      );
      setLastFailedPayload({ messages: historyToSend, attach });
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if ((!text && !attachedImage) || sending) return;

    const userMessage: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      text: text || "Mohon bantuannya untuk memeriksa foto ini.",
      time: nowTimeLabel(),
      imageDataUrl: attachedImage?.dataUrl,
    };

    const nextMessages = [...messages, userMessage];
    onMessagesChange(nextMessages);
    onMessageCreated?.(userMessage);
    setInputText("");
    const currentAttach = attachedImage;
    setAttachedImage(null);
    await requestAiReply(nextMessages, currentAttach);
  };

  const handleRetry = () => {
    if (!lastFailedPayload || sending) return;
    requestAiReply(lastFailedPayload.messages, lastFailedPayload.attach);
  };

  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-140px)] min-h-[540px] bg-white rounded-3xl border border-zinc-200/80 overflow-hidden shadow-xs">
      {/* Header */}
      <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between gap-4 shrink-0">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-zinc-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>

        <div className="flex items-center gap-3 text-left">
          <AiAvatar size={36} />
          <div>
            <p className="text-sm font-semibold text-zinc-900 leading-tight">
              Chat AI CheckSkin
            </p>
            <p className="text-[11px] text-zinc-500">Asisten Edukasi Skincare AI</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setLiveConsultationOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F2484F] px-3 py-2 text-xs font-medium text-white hover:bg-[#D93840] transition-colors"
            aria-label="Mulai konsultasi video dengan AI"
          >
            <Video className="w-4 h-4" />
            <span className="hidden sm:inline">Konsultasi video</span>
          </button>
          <button
            onClick={onBack}
            className="p-2 text-zinc-400 hover:text-zinc-900 rounded-full hover:bg-zinc-100"
            aria-label="Tutup Chat AI"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Attached scan summary toggle */}
      {latestScan && (
        <div className="px-5 py-2.5 bg-zinc-50 border-b border-zinc-100 flex items-center justify-between gap-3 text-xs shrink-0">
          <span className="text-zinc-600 truncate">
            Konteks scan: <strong className="text-zinc-900">{latestScan.analysis.primarySplit.mulusPercent}% Mulus</strong> ·{" "}
            {latestScan.analysis.skinType}
          </span>
          <button
            onClick={() => setShareScanContext((v) => !v)}
            className={`font-semibold whitespace-nowrap ${
              shareScanContext ? "text-[#F2484F]" : "text-zinc-500"
            }`}
          >
            {shareScanContext ? "Dilampirkan" : "Lampirkan"}
          </button>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-zinc-50/40">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
            >
              {!isUser && (
                <div className="mt-1">
                  <AiAvatar size={32} />
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? "bg-[#F2484F] text-white rounded-tr-sm"
                    : "bg-zinc-100 text-zinc-900 rounded-tl-sm"
                }`}
              >
                {!isUser && (
                  <p className="text-xs font-semibold text-zinc-700 mb-1">
                    Asisten AI
                  </p>
                )}
                {msg.imageDataUrl && (
                  <img
                    src={msg.imageDataUrl}
                    alt="Foto lampiran"
                    className="rounded-xl mb-2 max-h-52 w-auto object-cover"
                  />
                )}
                {isUser ? (
                  <p className="whitespace-pre-line">{msg.text}</p>
                ) : (
                  <FormattedAiMessage text={msg.text} />
                )}
                {!isUser && msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-zinc-200/80 flex flex-wrap gap-1.5">
                    {msg.sources.map((src) => {
                      let label = src.title || src.url;
                      try {
                        if (!src.title) {
                          label = new URL(src.url).hostname.replace(/^www\./, "");
                        }
                      } catch {
                        // Keep raw label
                      }
                      return (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 max-w-[210px] px-2 py-1 rounded-lg bg-white border border-zinc-200 text-[11px] font-medium text-zinc-700 hover:border-[#F2484F] hover:text-[#D93840] transition-colors"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate">{label}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
                <div
                  className={`flex items-center justify-end gap-1 mt-1.5 text-[11px] tabular-nums ${
                    isUser ? "text-white/80" : "text-zinc-400"
                  }`}
                >
                  <span>{msg.time}</span>
                  {isUser && <CheckCheck className="w-3.5 h-3.5" />}
                </div>
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex items-start gap-3">
            <AiAvatar size={32} />
            <div className="bg-zinc-100 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-2 h-2 rounded-full bg-zinc-400 animate-dot-bounce"
                  style={{ animationDelay: `${i * 0.14}s` }}
                />
              ))}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
            <span>{errorMsg}</span>
            {lastFailedPayload && (
              <button
                onClick={handleRetry}
                className="inline-flex items-center gap-1 font-semibold text-rose-800 hover:underline whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Coba Lagi</span>
              </button>
            )}
          </div>
        )}

        {messages.length <= 1 && !sending && (
          <div className="flex flex-wrap gap-2 pt-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => handleSend(prompt)}
                className="text-xs bg-white border border-zinc-200 hover:border-[#F2484F] hover:text-[#D93840] text-zinc-700 rounded-xl px-3.5 py-2 transition-colors text-left"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="p-3.5 border-t border-zinc-100 bg-white space-y-2 shrink-0">
        {attachedImage && (
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200">
            <img
              src={attachedImage.dataUrl}
              alt="Pratinjau lampiran"
              className="w-11 h-11 rounded-lg object-cover"
            />
            <span className="text-xs text-zinc-600 flex-1 truncate">
              Foto siap dikirim ke Chat AI
            </span>
            <button
              onClick={() => setAttachedImage(null)}
              className="p-1 text-zinc-400 hover:text-zinc-900"
              aria-label="Hapus lampiran"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            className="w-10 h-10 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-600 transition-colors shrink-0"
            aria-label="Lampirkan foto"
          >
            <ImagePlus className="w-5 h-5" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleAttachFile(f);
              e.target.value = "";
            }}
          />

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Tulis pertanyaan seputar kulit atau skincare..."
            className="flex-1 px-4 py-2.5 rounded-full bg-zinc-100 focus:bg-zinc-50 border border-transparent focus:border-[#F2484F] text-sm focus:outline-none transition-colors"
          />

          <button
            onClick={() => handleSend()}
            disabled={(!inputText.trim() && !attachedImage) || sending}
            className="w-10 h-10 rounded-full bg-[#F2484F] hover:bg-[#D93840] disabled:bg-zinc-200 disabled:text-zinc-400 text-white flex items-center justify-center transition-colors shrink-0"
            aria-label="Kirim pesan"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] text-zinc-400 text-center flex items-center justify-center gap-1">
          <Camera className="w-3 h-3" />
          <span>Asisten AI edukasi skincare, bukan pengganti dokter spesialis kulit.</span>
        </p>
      </div>

      {liveConsultationOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 text-sm text-white" role="status">
              Memuat konsultasi video...
            </div>
          }
        >
          <LiveConsultationModal
            latestScan={shareScanContext ? latestScan : null}
            userName={userName}
            onClose={() => setLiveConsultationOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
