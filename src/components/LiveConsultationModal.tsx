import { useEffect, useRef, useState } from "react";
import { GoogleGenAI, InteractionWebRTCTransport } from "@google/genai";
import type { InteractionWebRTCConnection } from "@google/genai";
import { Mic, MicOff, PhoneOff, X } from "lucide-react";
import type { SavedScanRecord } from "../types";
import { CheckSkinLogo } from "./BrandMark";

interface LiveConsultationModalProps {
  latestScan: SavedScanRecord | null;
  userName: string;
  onClose: () => void;
}

function buildScanSummary(scan: SavedScanRecord | null): string {
  if (!scan) return "Belum ada hasil scan wajah.";
  const a = scan.analysis;
  return `Jenis kulit ${a.skinType}; area bermasalah ${a.primarySplit.bermasalahPercent}%; dominan ${a.primarySplit.dominantLabel}; skor kesehatan ${a.overallHealthScore}/100; ringkasan ${a.summary}`;
}

function getStartupError(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "Izin kamera atau mikrofon ditolak. Izinkan akses di browser lalu coba lagi.";
  }
  if (error instanceof DOMException && error.name === "NotFoundError") {
    return "Kamera atau mikrofon tidak ditemukan pada perangkat ini.";
  }
  if (error instanceof DOMException && error.name === "NotReadableError") {
    return "Kamera atau mikrofon sedang digunakan aplikasi lain atau tidak dapat diakses.";
  }
  return error instanceof Error ? error.message : "Gagal membuka konsultasi video.";
}

async function waitForVideoFrame(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth > 0) return;

  await new Promise<void>((resolve, reject) => {
    const onLoaded = () => {
      window.clearTimeout(timeoutId);
      resolve();
    };
    const timeoutId = window.setTimeout(() => {
      video.removeEventListener("loadeddata", onLoaded);
      reject(new Error("Kamera tidak mengirim gambar. Periksa izin dan koneksi perangkat."));
    }, 5000);
    video.addEventListener("loadeddata", onLoaded, { once: true });
  });
}

export function LiveConsultationModal({ latestScan, userName, onClose }: LiveConsultationModalProps) {
  const streamRef = useRef<MediaStream | null>(null);
  const outgoingVideoTrackRef = useRef<MediaStreamTrack | null>(null);
  const frameIntervalRef = useRef<number | null>(null);
  const sessionRef = useRef<InteractionWebRTCConnection | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intentionalCloseRef = useRef(false);
  const [status, setStatus] = useState("Meminta izin kamera dan mikrofon...");
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const [micEnabled, setMicEnabled] = useState(true);
  const [inputTranscript, setInputTranscript] = useState("");
  const [outputTranscript, setOutputTranscript] = useState("");
  const scanSummary = buildScanSummary(latestScan);

  const stopOutgoingVideo = () => {
    if (frameIntervalRef.current !== null) {
      window.clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    outgoingVideoTrackRef.current?.stop();
    outgoingVideoTrackRef.current = null;
  };

  const cleanup = () => {
    intentionalCloseRef.current = true;
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session) {
      void session.cancel().catch((sessionError: unknown) => {
        console.warn("[Gemini Live] Gagal menutup sesi dengan rapi:", sessionError);
      });
    }

    stopOutgoingVideo();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  useEffect(() => {
    let cancelled = false;
    intentionalCloseRef.current = false;

    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Browser ini tidak mendukung akses kamera dan mikrofon.");
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 30, max: 30 } },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const preview = videoRef.current;
        if (!preview) throw new Error("Pratinjau kamera tidak tersedia.");
        preview.srcObject = stream;
        await preview.play();
        await waitForVideoFrame(preview);
        if (cancelled) return;

        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 360;
        const context = canvas.getContext("2d");
        if (!context || typeof canvas.captureStream !== "function") {
          throw new Error("Browser tidak mendukung pengiriman video Live.");
        }
        // Keep the local preview smooth while limiting Gemini's video input to 1 FPS.
        const drawFrame = () => {
          if (preview.videoWidth > 0 && preview.videoHeight > 0) {
            context.drawImage(preview, 0, 0, canvas.width, canvas.height);
          }
        };
        drawFrame();
        const lowRateVideoStream = canvas.captureStream(1);
        const outgoingVideoTrack = lowRateVideoStream.getVideoTracks()[0];
        if (!outgoingVideoTrack) throw new Error("Video kamera tidak dapat disiapkan untuk Gemini.");
        outgoingVideoTrackRef.current = outgoingVideoTrack;
        frameIntervalRef.current = window.setInterval(drawFrame, 1000);
        const outgoingStream = new MediaStream([...stream.getAudioTracks(), outgoingVideoTrack]);

        const tokenResponse = await fetch("/api/live-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ latestScanSummary: scanSummary, userName }),
        });
        const tokenPayload = await tokenResponse.json().catch(() => null);
        if (!tokenResponse.ok || typeof tokenPayload?.token !== "string" || typeof tokenPayload?.interactionId !== "string") {
          throw new Error(tokenPayload?.error || "Sesi konsultasi Live gagal dibuat.");
        }
        if (cancelled) return;

        const ai = new GoogleGenAI({ apiKey: tokenPayload.token, apiVersion: "v1beta" });
        const transport = new InteractionWebRTCTransport({
          mediaStream: outgoingStream,
          audioElement: audioRef.current,
        });
        const session = await ai.interactions.connect(tokenPayload.interactionId, {
          transport,
          api_version: "v1beta",
        });
        if (cancelled) {
          void session.cancel().catch((sessionError: unknown) => {
            console.warn("[Gemini Live] Gagal menutup sesi yang dibatalkan:", sessionError);
          });
          return;
        }

        sessionRef.current = session;
        setConnected(true);
        setStatus("Terhubung. Silakan mulai berbicara.");

        const transcriptSources = new Map<string, "user" | "model">();
        try {
          for await (const event of session.receive()) {
            if (intentionalCloseRef.current) break;
            if (event.event_type === "output.transcript.start" && event.transcript_id) {
              const source = event.source === "user" ? "user" : "model";
              transcriptSources.set(event.transcript_id, source);
              if (source === "user") setInputTranscript("");
              else setOutputTranscript("");
            } else if (event.event_type === "output.transcript.delta" && event.text) {
              const source = event.transcript_id
                ? transcriptSources.get(event.transcript_id) ?? "model"
                : "model";
              if (source === "user") {
                setInputTranscript((current) => `${current}${event.text}`.slice(-360));
              } else {
                setOutputTranscript((current) => `${current}${event.text}`.slice(-360));
              }
            } else if (event.event_type === "interaction.status_update") {
              setStatus(event.status === "idle" ? "Terhubung. Silakan berbicara." : "AI sedang merespons...");
            } else if (event.event_type === "error") {
              console.error("[Gemini Live] Server mengirim error:", event);
              setError("Koneksi konsultasi mengalami gangguan. Akhiri panggilan lalu coba lagi.");
              setStatus("Koneksi terganggu");
            }
          }
        } catch (receiveError) {
          if (!intentionalCloseRef.current) {
            console.error("[Gemini Live] Gagal menerima respons:", receiveError);
            setError("Koneksi Live terputus. Periksa internet lalu mulai konsultasi lagi.");
            setStatus("Koneksi terputus");
          }
        }
      } catch (startupError) {
        if (!cancelled) {
          console.error("[Gemini Live] Gagal memulai konsultasi:", startupError);
          setError(getStartupError(startupError));
          setStatus("Konsultasi tidak dapat dimulai");
          stopOutgoingVideo();
          streamRef.current?.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
          if (videoRef.current) videoRef.current.srcObject = null;
        }
      }
    };

    void start();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [scanSummary, userName]);

  const toggleMic = () => {
    const nextEnabled = !micEnabled;
    const changed = sessionRef.current?.transport.setAudioEnabled(nextEnabled);
    if (changed === false) {
      setError("Mikrofon tidak dapat diubah. Coba mulai ulang konsultasi.");
      return;
    }
    setMicEnabled(nextEnabled);
  };

  const handleClose = () => {
    cleanup();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-3 backdrop-blur-sm sm:p-6">
      <div className="flex h-[min(820px,calc(100vh-24px))] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white sm:px-5">
          <div>
            <p className="font-semibold">Konsultasi Video AI</p>
            <p className="text-xs text-zinc-400">{status}</p>
          </div>
          <button
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/15"
            aria-label="Tutup konsultasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error ? (
          <div role="alert" className="mx-4 mt-4 rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-100">
            {error}
          </div>
        ) : null}

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 bg-zinc-900 p-3 md:grid-cols-2 md:gap-4 md:p-4">
          <div className="relative min-h-40 overflow-hidden rounded-2xl bg-zinc-800 md:min-h-0">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full -scale-x-100 object-cover"
              aria-label="Pratinjau kamera Anda"
            />
            <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
              Kamera Anda
            </span>
          </div>

          <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl bg-zinc-950 px-5 py-4 text-center text-white md:min-h-0">
            <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full border border-[#F2484F]/40 bg-[#F2484F]/15">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F2484F] shadow-xl">
                <CheckSkinLogo size={36} />
              </div>
            </div>
            <p className="font-semibold">Asisten AI CheckSkin</p>
            <p className="mt-1 text-xs text-zinc-400">AI merespons dengan suara; video yang tampil adalah kamera Anda.</p>
            <div className="mt-5 max-h-28 w-full overflow-y-auto space-y-2 text-left">
              {inputTranscript ? (
                <p className="ml-auto max-w-[90%] rounded-2xl bg-white/10 px-3 py-2 text-sm text-zinc-200">
                  Anda: {inputTranscript}
                </p>
              ) : null}
              {outputTranscript ? (
                <p className="mr-auto max-w-[90%] rounded-2xl bg-[#F2484F]/15 px-3 py-2 text-sm text-white">
                  AI: {outputTranscript}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <p className="border-t border-white/10 bg-zinc-950 px-4 py-2 text-center text-[11px] text-zinc-400">
          Dengan melanjutkan, kamera dan mikrofon dikirim ke Gemini selama panggilan{latestScan ? ", termasuk ringkasan scan yang dilampirkan" : ""}. CheckSkin tidak merekam panggilan.
        </p>
        <div className="flex h-20 items-center justify-center gap-3 border-t border-white/10 bg-zinc-950 px-4">
          <button
            onClick={toggleMic}
            disabled={!connected}
            className={`flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-40 ${micEnabled ? "bg-white text-zinc-900" : "bg-zinc-700 text-white"}`}
            aria-label={micEnabled ? "Matikan mikrofon" : "Nyalakan mikrofon"}
          >
            {micEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </button>
          <button
            onClick={handleClose}
            className="flex h-11 w-14 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
            aria-label="Akhiri panggilan"
          >
            <PhoneOff className="h-5 w-5" />
          </button>
        </div>
        <audio ref={audioRef} autoPlay className="sr-only" />
      </div>
    </div>
  );
}
