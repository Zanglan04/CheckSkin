import { useEffect, useRef, useState } from "react";
import { GoogleGenAI, Modality } from "@google/genai";
import type { LiveServerMessage, Session } from "@google/genai";
import { Mic, MicOff, PhoneOff, Video, VideoOff, X } from "lucide-react";
import type { SavedScanRecord } from "../types";

interface LiveConsultationModalProps {
  latestScan: SavedScanRecord | null;
  userName: string;
  onClose: () => void;
}

function buildScanSummary(scan: SavedScanRecord | null): string {
  if (!scan) return "Belum ada hasil scan wajah.";
  const a = scan.analysis;
  return `Jenis kulit ${a.skinType}; tingkat area bermasalah ${a.primarySplit.bermasalahPercent}%; dominan ${a.primarySplit.dominantLabel}; skor kesehatan ${a.overallHealthScore}/100; ringkasan ${a.summary}`;
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function LiveConsultationModal({ latestScan, userName, onClose }: LiveConsultationModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const playbackQueueRef = useRef<AudioBufferSourceNode[]>([]);
  const [status, setStatus] = useState("Meminta izin kamera dan mikrofon...");
  const [error, setError] = useState("");
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [inputTranscript, setInputTranscript] = useState("");
  const [outputTranscript, setOutputTranscript] = useState("");

  const stopPlayback = () => {
    playbackQueueRef.current.forEach((source) => {
      try { source.stop(); } catch { /* already stopped */ }
    });
    playbackQueueRef.current = [];
  };

  const closeSession = () => {
    stopPlayback();
    sessionRef.current?.close();
    sessionRef.current = null;
    processorRef.current?.disconnect();
    processorRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    void audioContextRef.current?.close();
    audioContextRef.current = null;
  };

  const playPcm16 = async (base64: string) => {
    if (!base64) return;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    const context = audioContextRef.current;
    if (!context) return;
    const sampleCount = Math.floor(bytes.length / 2);
    const buffer = context.createBuffer(1, sampleCount, 24000);
    const channel = buffer.getChannelData(0);
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = view.getInt16(i * 2, true) / 32768;
    }

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    playbackQueueRef.current.push(source);
    source.onended = () => {
      playbackQueueRef.current = playbackQueueRef.current.filter((item) => item !== source);
    };
    source.start();
  };

  useEffect(() => {
    let cancelled = false;

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const tokenRes = await fetch("/api/live-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            latestScanSummary: buildScanSummary(latestScan),
            userName,
          }),
        });
        const tokenPayload = await tokenRes.json().catch(() => null);
        if (!tokenRes.ok || !tokenPayload?.token) {
          throw new Error(tokenPayload?.error || "Sesi konsultasi suara gagal dibuat.");
        }

        const ai = new GoogleGenAI({
          apiKey: tokenPayload.token,
          httpOptions: { apiVersion: "v1alpha" },
        });

        const session = await ai.live.connect({
          model: "gemini-live-2.5-flash-preview",
          config: {
            responseModalities: [Modality.AUDIO],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
          callbacks: {
            onopen: () => setStatus("Terhubung - silakan mulai bicara"),
            onmessage: (message: LiveServerMessage) => {
              const serverText = message.serverContent;
              if (serverText?.inputTranscription?.text) {
                setInputTranscript(serverText.inputTranscription.text);
              } else if (serverText?.interimInputTranscription?.text) {
                setInputTranscript(serverText.interimInputTranscription.text);
              }
              if (serverText?.outputTranscription?.text) {
                setOutputTranscript((current) => `${current}${serverText.outputTranscription?.text || ""}`);
              }
              if (serverText?.interrupted) stopPlayback();
              if (message.data) void playPcm16(message.data);
            },
            onerror: () => setError("Koneksi Live terputus. Silakan coba lagi."),
            onclose: () => setStatus("Sesi konsultasi selesai"),
          },
        });
        sessionRef.current = session;

        const audioContext = new AudioContext({ sampleRate: 16000 });
        audioContextRef.current = audioContext;
        await audioContext.resume();
        const source = audioContext.createMediaStreamSource(stream);
        const processor = audioContext.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (event) => {
          if (!micEnabled) return;
          const input = event.inputBuffer.getChannelData(0);
          const pcm = new Int16Array(input.length);
          for (let i = 0; i < input.length; i++) {
            const sample = Math.max(-1, Math.min(1, input[i]));
            pcm[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
          }
          session.sendRealtimeInput({
            media: { data: encodeBase64(new Uint8Array(pcm.buffer)), mimeType: "audio/pcm;rate=16000" },
          });
        };
        source.connect(processor);
        processor.connect(audioContext.destination);

        const canvas = canvasRef.current;
        const video = videoRef.current;
        const frameTimer = window.setInterval(() => {
          if (!canvas || !video || video.readyState < 2 || !cameraEnabled) return;
          canvas.width = 480;
          canvas.height = Math.round((video.videoHeight / video.videoWidth) * 480) || 360;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const image = canvas.toDataURL("image/jpeg", 0.6).split(";")[1]?.replace("base64,", "") || "";
          if (image) {
            session.sendRealtimeInput({ media: { data: image, mimeType: "image/jpeg" } });
          }
        }, 1000);

        return () => window.clearInterval(frameTimer);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Gagal membuka konsultasi suara.");
      }
    };

    let frameCleanup: (() => void) | undefined;
    void start().then((cleanup) => { frameCleanup = cleanup; });

    return () => {
      cancelled = true;
      frameCleanup?.();
      closeSession();
    };
  }, [latestScan, userName]);

  const toggleMic = () => {
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !micEnabled; });
    setMicEnabled((current) => !current);
  };

  const toggleCamera = () => {
    streamRef.current?.getVideoTracks().forEach((track) => { track.enabled = !cameraEnabled; });
    setCameraEnabled((current) => !current);
  };

  const handleClose = () => {
    closeSession();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl h-[min(820px,calc(100vh-24px))] bg-zinc-950 rounded-3xl overflow-hidden border border-white/10 shadow-2xl flex flex-col">
        <div className="px-4 sm:px-5 py-3 flex items-center justify-between text-white border-b border-white/10">
          <div>
            <p className="font-semibold">Konsultasi Suara AI</p>
            <p className="text-xs text-zinc-400">{status}</p>
          </div>
          <button onClick={handleClose} className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center" aria-label="Tutup konsultasi">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error ? (
          <div className="m-4 p-4 rounded-xl border border-red-400/30 bg-red-500/10 text-red-100 text-sm">{error}</div>
        ) : null}

        <div className="relative flex-1 min-h-0 bg-zinc-900">
          <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
          <canvas ref={canvasRef} className="hidden" />
          <div className="absolute left-4 right-4 bottom-4 space-y-2 pointer-events-none">
            {inputTranscript ? (
              <div className="ml-auto max-w-[80%] rounded-2xl bg-white/90 text-zinc-900 px-4 py-2 text-sm">{inputTranscript}</div>
            ) : null}
            {outputTranscript ? (
              <div className="mr-auto max-w-[80%] rounded-2xl bg-zinc-950/85 text-white px-4 py-2 text-sm">{outputTranscript}</div>
            ) : null}
          </div>
        </div>

        <div className="h-20 px-4 flex items-center justify-center gap-3 bg-zinc-950 border-t border-white/10">
          <button onClick={toggleMic} className={`w-11 h-11 rounded-full flex items-center justify-center ${micEnabled ? "bg-white text-zinc-900" : "bg-zinc-700 text-white"}`} aria-label={micEnabled ? "Matikan mikrofon" : "Nyalakan mikrofon"}>
            {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>
          <button onClick={toggleCamera} className={`w-11 h-11 rounded-full flex items-center justify-center ${cameraEnabled ? "bg-white text-zinc-900" : "bg-zinc-700 text-white"}`} aria-label={cameraEnabled ? "Matikan kamera" : "Nyalakan kamera"}>
            {cameraEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>
          <button onClick={handleClose} className="w-14 h-11 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center" aria-label="Akiri panggilan">
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
