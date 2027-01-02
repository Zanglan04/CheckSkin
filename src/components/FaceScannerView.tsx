import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  ChevronRight,
  Droplets,
  Eye,
  Filter,
  FlipHorizontal,
  Flower2,
  Leaf,
  Plus,
  RotateCcw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  MessageCircle,
  Sun,
  Upload,
  X,
} from "lucide-react";
import { ShareSheetModal } from "./ShareSheetModal";
import {
  analyzeImagePixels,
  type ObjectivePixelMetrics,
} from "../utils/skinMetrics";
import type {
  RecommendedIngredient,
  SavedScanRecord,
  SeverityLabel,
  SkinAnalysisResult,
  SpotMarker,
  ZoneAnalysisItem,
} from "../types";

type AngleKey = "Depan" | "Pipi Kiri" | "Pipi Kanan";

interface FaceScannerViewProps {
  initialRecord?: SavedScanRecord | null;
  onSaveScan: (record: SavedScanRecord) => void;
  onAskDoctor: (record: SavedScanRecord) => void;
  onAddSuggestedStep: (stepName: string, keyIngredient: string, period: "morning" | "evening") => void;
  onApplySuggestedRoutine: (routine: SkinAnalysisResult["suggestedRoutine"]) => void;
  onBack: () => void;
}

const DOT_COLORS = ["#EF4444", "#3B82F6", "#22C55E", "#EAB308", "#F97316"];

const SPOT_TYPE_META: Record<
  SpotMarker["type"],
  { label: string; color: string; bg: string }
> = {
  jerawat: { label: "Jerawat", color: "#EF4444", bg: "rgba(239, 68, 68, 0.24)" },
  kemerahan: { label: "Kemerahan", color: "#F97316", bg: "rgba(249, 115, 22, 0.24)" },
  bekas: { label: "Bekas / PIH", color: "#A855F7", bg: "rgba(168, 85, 247, 0.24)" },
  pori: { label: "Pori / Komedo", color: "#3B82F6", bg: "rgba(59, 130, 246, 0.24)" },
  flek: { label: "Flek Hitam", color: "#EAB308", bg: "rgba(234, 179, 8, 0.26)" },
};

function severityTextClass(severity: SeverityLabel): string {
  switch (severity) {
    case "Baik":
      return "text-emerald-600";
    case "Ringan":
      return "text-amber-600";
    case "Sedang":
      return "text-orange-600";
    case "Perlu Perhatian":
      return "text-rose-600";
  }
}

function severityBarClass(severity: SeverityLabel): string {
  switch (severity) {
    case "Baik":
      return "bg-emerald-500";
    case "Ringan":
      return "bg-amber-500";
    case "Sedang":
      return "bg-orange-500";
    case "Perlu Perhatian":
      return "bg-rose-500";
  }
}

function IngredientIcon({ iconKey }: { iconKey: RecommendedIngredient["iconKey"] }) {
  const cls = "w-5 h-5 text-[#F2484F]";
  switch (iconKey) {
    case "filter":
      return <Filter className={cls} />;
    case "leaf":
      return <Leaf className={cls} />;
    case "droplet":
      return <Droplets className={cls} />;
    case "flower":
      return <Flower2 className={cls} />;
    case "shield":
      return <ShieldCheck className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

async function compressImageToDataUrl(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  maxDimension = 1600,
  quality = 0.94,
  mirror = false
): Promise<{ dataUrl: string; mimeType: string; metrics: ObjectivePixelMetrics | null }> {
  let w = 0;
  let h = 0;
  if (source instanceof HTMLVideoElement) {
    w = source.videoWidth;
    h = source.videoHeight;
  } else if (source instanceof HTMLImageElement) {
    w = source.naturalWidth || source.width;
    h = source.naturalHeight || source.height;
  } else {
    w = source.width;
    h = source.height;
  }

  const metrics = analyzeImagePixels(source, mirror);

  const scale = Math.min(1, maxDimension / Math.max(w, h));
  const outW = Math.max(1, Math.round(w * scale));
  const outH = Math.max(1, Math.round(h * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  if (mirror) {
    ctx.translate(outW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, outW, outH);

  return {
    dataUrl: canvas.toDataURL("image/jpeg", quality),
    mimeType: "image/jpeg",
    metrics,
  };
}

export function FaceScannerView({
  initialRecord,
  onSaveScan,
  onAskDoctor,
  onAddSuggestedStep,
  onApplySuggestedRoutine,
  onBack,
}: FaceScannerViewProps) {
  const [mode, setMode] = useState<"camera" | "upload">("camera");
  const [precisionMode, setPrecisionMode] = useState<"single" | "multi">("single");
  const [activeAngle, setActiveAngle] = useState<AngleKey>("Depan");
  const [mirrorCamera, setMirrorCamera] = useState(true);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [liveQuality, setLiveQuality] = useState<ObjectivePixelMetrics | null>(null);

  const [anglePhotos, setAnglePhotos] = useState<Partial<Record<AngleKey, { dataUrl: string; mimeType: string; metrics: ObjectivePixelMetrics | null }>>>(() => {
    if (!initialRecord) return {};
    const map: Partial<Record<AngleKey, { dataUrl: string; mimeType: string; metrics: ObjectivePixelMetrics | null }>> = {
      Depan: {
        dataUrl: initialRecord.imageDataUrl,
        mimeType: "image/jpeg",
        metrics: null,
      },
    };
    initialRecord.sideImages?.forEach((s) => {
      map[s.angle] = { dataUrl: s.dataUrl, mimeType: "image/jpeg", metrics: null };
    });
    return map;
  });

  const [capturedFront, setCapturedFront] = useState<string | null>(
    initialRecord?.imageDataUrl || null
  );
  const [pixelMetrics, setPixelMetrics] = useState<ObjectivePixelMetrics | null>(null);
  const [userNotes, setUserNotes] = useState(initialRecord?.userNotes || "");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStepIndex, setAnalysisStepIndex] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SkinAnalysisResult | null>(
    initialRecord?.analysis || null
  );

  const [overlayMode, setOverlayMode] = useState<"zones" | "spots" | "clean">("spots");
  const [highConfOnly, setHighConfOnly] = useState(false);
  const [selectedZone, setSelectedZone] = useState<ZoneAnalysisItem | null>(null);
  const [selectedSpotIdx, setSelectedSpotIdx] = useState<number | null>(null);
  const [showIngredientDetail, setShowIngredientDetail] = useState(false);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(initialRecord?.id || null);
  const [showSavedToast, setShowSavedToast] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [addedRoutineKeys, setAddedRoutineKeys] = useState<Set<string>>(new Set());

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetAngleRef = useRef<AngleKey>("Depan");

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  useEffect(() => {
    if (capturedFront || mode !== "camera") {
      stopCamera();
      return;
    }

    let cancelled = false;
    setCameraError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Browser ini tidak mendukung akses kamera langsung. Gunakan mode Unggah Foto.");
      setMode("upload");
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1600 },
          height: { ideal: 1200 },
        },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError(
            "Izin kamera belum aktif atau tidak ditemukan. Anda tetap bisa mengunggah foto wajah yang jelas."
          );
          setMode("upload");
        }
      });

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [capturedFront, mode, stopCamera]);

  useEffect(() => {
    if (!cameraReady || capturedFront || mode !== "camera") return;
    const id = window.setInterval(() => {
      if (videoRef.current) {
        const q = analyzeImagePixels(videoRef.current, mirrorCamera);
        if (q) setLiveQuality(q);
      }
    }, 650);
    return () => window.clearInterval(id);
  }, [cameraReady, capturedFront, mode, mirrorCamera]);

  useEffect(() => {
    if (!analyzing) return;
    setAnalysisStepIndex(0);
    let i = 0;
    const id = window.setInterval(() => {
      i = Math.min(3, i + 1);
      setAnalysisStepIndex(i);
    }, 1200);
    return () => window.clearInterval(id);
  }, [analyzing]);

  const ANALYSIS_STAGES = [
    "Mengkalibrasi pencahayaan, fokus & indeks piksel kulit...",
    "Memeriksa deteksi filter, makeup & orientasi anatomi...",
    "Memetakan 5 zona & verifikasi silang multi-sudut...",
    "Menyusun skor konsisten, bahan aktif & rutinitas...",
  ];

  const visibleSpots = useMemo(() => {
    if (!analysis?.spotMarkers) return [];
    if (!highConfOnly) return analysis.spotMarkers;
    return analysis.spotMarkers.filter((s) => (s.confidence ?? 80) >= 75);
  }, [analysis, highConfOnly]);

  const runAnalysis = async (
    payloadPhotos: Partial<Record<AngleKey, { dataUrl: string; mimeType: string; metrics: ObjectivePixelMetrics | null }>>
  ) => {
    const front = payloadPhotos.Depan;
    if (!front) return;

    setCapturedFront(front.dataUrl);
    setPixelMetrics(front.metrics);
    setAnalyzing(true);
    setAnalysisError(null);
    setAnalysis(null);
    setSelectedZone(null);
    setSelectedSpotIdx(null);
    setSavedRecordId(null);
    setAddedRoutineKeys(new Set());

    const images: Array<{ angle: string; imageBase64: string; mimeType: string }> = [
      { angle: "Depan", imageBase64: front.dataUrl, mimeType: front.mimeType },
    ];
    if (payloadPhotos["Pipi Kiri"]) {
      images.push({
        angle: "Pipi Kiri",
        imageBase64: payloadPhotos["Pipi Kiri"].dataUrl,
        mimeType: payloadPhotos["Pipi Kiri"].mimeType,
      });
    }
    if (payloadPhotos["Pipi Kanan"]) {
      images.push({
        angle: "Pipi Kanan",
        imageBase64: payloadPhotos["Pipi Kanan"].dataUrl,
        mimeType: payloadPhotos["Pipi Kanan"].mimeType,
      });
    }

    try {
      const response = await fetch("/api/analyze-face", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images,
          pixelMetrics: front.metrics,
          userNotes: userNotes.trim(),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || "Gagal menganalisis wajah.");
      }

      const result = payload.analysis as SkinAnalysisResult;
      setAnalysis(result);
      onApplySuggestedRoutine(result.suggestedRoutine);
      setAddedRoutineKeys(
        new Set([
          ...result.suggestedRoutine.morning.map((step) => `m-${step.step}`),
          ...result.suggestedRoutine.evening.map((step) => `e-${step.step}`),
        ])
      );
      if (result.zoneAnalysis?.length) {
        const firstVisible = result.zoneAnalysis.find((z) => z.visible) || result.zoneAnalysis[0];
        setSelectedZone(firstVisible);
      }
      setOverlayMode(result.spotMarkers?.length ? "spots" : "zones");
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menganalisis foto."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCaptureCamera = async () => {
    if (!videoRef.current || !cameraReady) return;
    try {
      // Do NOT mirror before sending to Gemini so anatomical left/right stays exact,
      // Wait: if mirrorCamera is true, user expects selfie screen matching what they see,
      // we save non-mirrored raw frame OR mirror consistently with anatomical note.
      // Passing mirror=false preserves true physical left/right patient perspective!
      const shot = await compressImageToDataUrl(
        videoRef.current,
        1024,
        0.82,
        false
      );

      if (precisionMode === "single") {
        const next = { Depan: shot };
        setAnglePhotos(next);
        stopCamera();
        await runAnalysis(next);
      } else {
        const next = { ...anglePhotos, [activeAngle]: shot };
        setAnglePhotos(next);
        if (activeAngle === "Depan") {
          setActiveAngle("Pipi Kiri");
        } else if (activeAngle === "Pipi Kiri") {
          setActiveAngle("Pipi Kanan");
        } else {
          stopCamera();
          await runAnalysis(next);
        }
      }
    } catch {
      setAnalysisError("Gagal mengambil gambar dari kamera.");
    }
  };

  const handleFileSelected = async (file: File, targetAngle: AngleKey) => {
    if (!file.type.startsWith("image/")) {
      setAnalysisError("Pilih file gambar berformat JPG, PNG, atau WebP.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const rawUrl = String(reader.result);
      const img = new Image();
      img.onload = async () => {
        try {
          const shot = await compressImageToDataUrl(img, 1024, 0.82, false);
          const next = { ...anglePhotos, [targetAngle]: shot };
          setAnglePhotos(next);

          if (precisionMode === "single" && targetAngle === "Depan") {
            await runAnalysis(next);
          }
        } catch {
          setAnalysisError("Gagal memproses foto yang diunggah.");
        }
      };
      img.onerror = () => setAnalysisError("File gambar rusak atau tidak didukung.");
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRetake = () => {
    setCapturedFront(null);
    setAnglePhotos({});
    setActiveAngle("Depan");
    setPixelMetrics(null);
    setAnalysis(null);
    setAnalysisError(null);
    setSelectedZone(null);
    setSelectedSpotIdx(null);
    setShowIngredientDetail(false);
    setSavedRecordId(null);
  };

  const buildCurrentRecord = (): SavedScanRecord | null => {
    if (!capturedFront || !analysis) return null;
    const sideImages: Array<{ angle: "Pipi Kiri" | "Pipi Kanan"; dataUrl: string }> = [];
    if (anglePhotos["Pipi Kiri"]) {
      sideImages.push({ angle: "Pipi Kiri", dataUrl: anglePhotos["Pipi Kiri"].dataUrl });
    }
    if (anglePhotos["Pipi Kanan"]) {
      sideImages.push({ angle: "Pipi Kanan", dataUrl: anglePhotos["Pipi Kanan"].dataUrl });
    }

    return {
      id: savedRecordId || `scan-${Date.now()}`,
      createdAt:
        initialRecord?.id === savedRecordId
          ? initialRecord.createdAt
          : new Date().toISOString(),
      imageDataUrl: capturedFront,
      sideImages: sideImages.length ? sideImages : undefined,
      userNotes: userNotes.trim() || undefined,
      pixelMetrics: pixelMetrics
        ? {
            erythemaIndex: pixelMetrics.erythemaIndex,
            shineIndex: pixelMetrics.shineIndex,
            evennessIndex: pixelMetrics.evennessIndex,
            textureRoughness: pixelMetrics.textureRoughness,
            sharpness: pixelMetrics.sharpness,
            brightness: pixelMetrics.brightness,
          }
        : initialRecord?.pixelMetrics,
      analysis,
    };
  };

  const handleSave = () => {
    const rec = buildCurrentRecord();
    if (!rec) return;
    onSaveScan(rec);
    setSavedRecordId(rec.id);
    setShowSavedToast(true);
    window.setTimeout(() => setShowSavedToast(false), 1800);
  };

  const handleDoctorClick = () => {
    const rec = buildCurrentRecord();
    if (!rec) return;
    onAskDoctor(rec);
  };

  // Full-screen Ingredient Detail View (PDF page 6)
  if (showIngredientDetail && analysis) {
    return (
      <div className="space-y-6 pb-24">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 pb-4">
          <button
            onClick={() => setShowIngredientDetail(false)}
            className="w-10 h-10 rounded-full border border-zinc-200 bg-white flex items-center justify-center text-zinc-700 hover:bg-zinc-50 transition-colors"
            aria-label="Kembali ke hasil analisis"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg sm:text-xl font-semibold text-zinc-900">
            Kandungan Skincare
          </h1>
          <button
            onClick={() => setShowIngredientDetail(false)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            aria-label="Tutup detail kandungan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            {analysis.recommendedIngredients.map((item) => (
              <article
                key={item.name}
                className="bg-white rounded-2xl border border-zinc-200/80 p-6 space-y-3"
              >
                <div className="flex items-center gap-3 pb-3 border-b border-zinc-100">
                  <div className="w-10 h-10 rounded-xl bg-[#FDECEE] flex items-center justify-center shrink-0">
                    <IngredientIcon iconKey={item.iconKey} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-semibold text-zinc-900">
                      {item.name}
                    </h2>
                    <p className="text-xs text-zinc-500">{item.benefitTag}</p>
                  </div>
                </div>

                <p className="text-sm text-zinc-700 leading-relaxed">{item.description}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
                  <div className="bg-zinc-50 rounded-xl p-3.5 space-y-1">
                    <p className="font-semibold text-zinc-900">Mengapa Cocok untuk Wajah Anda</p>
                    <p className="text-zinc-600 leading-relaxed">{item.matchReason}</p>
                  </div>
                  <div className="bg-zinc-50 rounded-xl p-3.5 space-y-1">
                    <p className="font-semibold text-zinc-900">Cara Pakai &amp; Perhatian</p>
                    <p className="text-zinc-600 leading-relaxed">{item.recommendedUsage}</p>
                    <p className="text-amber-700 pt-1">{item.caution}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <aside className="lg:col-span-4 space-y-5">
            {analysis.avoidIngredients.length > 0 && (
              <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 space-y-3">
                <div className="flex items-center gap-2 text-rose-600">
                  <ShieldAlert className="w-5 h-5" />
                  <h3 className="text-base font-semibold text-zinc-900">
                    Sebaiknya Dibatasi
                  </h3>
                </div>
                <ul className="space-y-3">
                  {analysis.avoidIngredients.map((av) => (
                    <li key={av.name} className="pb-3 border-b border-zinc-100 last:border-b-0 last:pb-0">
                      <p className="text-sm font-semibold text-zinc-900">{av.name}</p>
                      <p className="text-xs text-zinc-600 mt-0.5 leading-relaxed">{av.reason}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 space-y-4">
              <h3 className="text-base font-semibold text-zinc-900">
                Rekomendasi Rutinitas
              </h3>
              {addedRoutineKeys.size > 0 && (
                <p className="text-xs text-emerald-700">
                  Rekomendasi ini otomatis ditambahkan ke halaman Rutinitas dan dapat Anda ubah.
                </p>
              )}

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-amber-700">Pagi Hari</p>
                {analysis.suggestedRoutine.morning.map((s) => {
                  const key = `m-${s.step}`;
                  const added = addedRoutineKeys.has(key);
                  return (
                    <div
                      key={key}
                      className="flex items-start justify-between gap-2 text-xs bg-amber-50/60 rounded-xl p-3"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-zinc-900">{s.step}</p>
                        <p className="text-zinc-600">{s.keyIngredient}</p>
                      </div>
                      <button
                        onClick={() => {
                          onAddSuggestedStep(s.step, s.keyIngredient, "morning");
                          setAddedRoutineKeys((prev) => new Set(prev).add(key));
                        }}
                        disabled={added}
                        className={`px-2.5 py-1.5 rounded-lg font-medium shrink-0 inline-flex items-center gap-1 transition-colors ${
                          added
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-white border border-amber-200 text-amber-800 hover:bg-amber-100"
                        }`}
                      >
                        {added ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        <span>{added ? "Ditambah" : "Tambah"}</span>
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5 pt-2">
                <p className="text-xs font-semibold text-violet-700">Malam Hari</p>
                {analysis.suggestedRoutine.evening.map((s) => {
                  const key = `e-${s.step}`;
                  const added = addedRoutineKeys.has(key);
                  return (
                    <div
                      key={key}
                      className="flex items-start justify-between gap-2 text-xs bg-violet-50/60 rounded-xl p-3"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-zinc-900">{s.step}</p>
                        <p className="text-zinc-600">{s.keyIngredient}</p>
                      </div>
                      <button
                        onClick={() => {
                          onAddSuggestedStep(s.step, s.keyIngredient, "evening");
                          setAddedRoutineKeys((prev) => new Set(prev).add(key));
                        }}
                        disabled={added}
                        className={`px-2.5 py-1.5 rounded-lg font-medium shrink-0 inline-flex items-center gap-1 transition-colors ${
                          added
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-white border border-violet-200 text-violet-800 hover:bg-violet-100"
                        }`}
                      >
                        {added ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        <span>{added ? "Ditambah" : "Tambah"}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>

        <div className="sticky bottom-20 lg:bottom-4 z-20 flex items-center gap-2.5 bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-zinc-200 shadow-lg max-w-xl mx-auto">
          <button
            onClick={handleSave}
            className={`flex-1 min-h-[46px] px-3 sm:px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
              savedRecordId
                ? "bg-[#FDECEE] text-[#D93840] border border-[#F9B8BC]"
                : "bg-zinc-100 hover:bg-zinc-200 text-zinc-900"
            }`}
          >
            {savedRecordId && <Check className="w-4 h-4" />}
            <span>{savedRecordId ? "Tersimpan" : "Simpan"}</span>
          </button>
          <button
            onClick={() => setShareOpen(true)}
            className="min-h-[46px] px-3.5 rounded-xl bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-800 font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors shrink-0"
            aria-label="Bagikan Hasil Analisis"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Bagikan</span>
          </button>
          <button
            onClick={handleDoctorClick}
            className="flex-1 min-h-[46px] px-3 sm:px-4 rounded-xl bg-[#F2484F] hover:bg-[#D93840] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Tanya AI</span>
          </button>
        </div>

        <ShareSheetModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          scanResult={analysis}
        />

        {showSavedToast && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4 pointer-events-none">
            <div className="bg-white/95 rounded-3xl px-10 py-8 shadow-xl border border-[#F9B8BC] flex flex-col items-center gap-3">
              <div className="w-20 h-20 rounded-full border-2 border-[#F2484F] flex items-center justify-center bg-[#FDECEE]">
                <Check className="w-10 h-10 text-[#F2484F]" strokeWidth={2.5} />
              </div>
              <p className="text-lg font-semibold text-[#F2484F]">Tersimpan</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  const displayedPixelMetrics = pixelMetrics || initialRecord?.pixelMetrics || null;
  const activeQualityWarning =
    liveQuality &&
    (liveQuality.lightingLabel !== "Optimal" ||
      liveQuality.sharpnessLabel === "Sedikit Buram");

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-full border border-zinc-200 bg-white flex items-center justify-center text-zinc-700 hover:bg-zinc-50 transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-zinc-900">
              Pindai Wajah Anda
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500">
              Kalibrasi piksel + analisis visual mendalam multi-sudut
            </p>
          </div>
        </div>

        {!capturedFront ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-xl bg-zinc-200/70">
              <button
                onClick={() => {
                  setPrecisionMode("single");
                  setActiveAngle("Depan");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  precisionMode === "single"
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                1 Foto
              </button>
              <button
                onClick={() => {
                  setPrecisionMode("multi");
                  setActiveAngle("Depan");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  precisionMode === "multi"
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                3 Sudut (Presisi)
              </button>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-zinc-200/70">
              <button
                onClick={() => setMode("camera")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === "camera"
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                Kamera
              </button>
              <button
                onClick={() => setMode("upload")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === "upload"
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                Unggah
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={handleRetake}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-zinc-200 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Pindai Ulang</span>
          </button>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Camera / Upload / Analyzed Photo Canvas */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative rounded-3xl overflow-hidden bg-zinc-900 aspect-[3/4] max-h-[620px] w-full mx-auto shadow-sm">
            {!capturedFront ? (
              mode === "camera" ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${mirrorCamera ? "-scale-x-100" : ""}`}
                  />

                  {/* Face Framing Corner Brackets matching PDF page 2 */}
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-8 sm:p-12">
                    <div className="relative w-full max-w-[300px] aspect-[3/4]">
                      <span className="absolute top-0 left-0 w-10 h-10 border-t-[3px] border-l-[3px] border-white/95 rounded-tl-2xl" />
                      <span className="absolute top-0 right-0 w-10 h-10 border-t-[3px] border-r-[3px] border-white/95 rounded-tr-2xl" />
                      <span className="absolute bottom-0 left-0 w-10 h-10 border-b-[3px] border-l-[3px] border-white/95 rounded-bl-2xl" />
                      <span className="absolute bottom-0 right-0 w-10 h-10 border-b-[3px] border-r-[3px] border-white/95 rounded-br-2xl" />
                      <div className="w-full h-full rounded-[48%] border border-white/40 border-dashed" />
                    </div>
                  </div>

                  {/* Live Calibration HUD */}
                  {cameraReady && liveQuality && (
                    <div className="absolute top-4 left-4 right-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-white bg-black/60 backdrop-blur-md px-3.5 py-2 rounded-xl">
                        <span className="inline-flex items-center gap-1.5">
                          <Sun
                            className={`w-3.5 h-3.5 ${
                              liveQuality.lightingLabel === "Optimal"
                                ? "text-emerald-300"
                                : "text-amber-300"
                            }`}
                          />
                          <span>{liveQuality.lightingLabel}</span>
                        </span>
                        <span className="text-white/30">|</span>
                        <span className="inline-flex items-center gap-1.5">
                          <Eye
                            className={`w-3.5 h-3.5 ${
                              liveQuality.sharpnessLabel === "Tajam"
                                ? "text-emerald-300"
                                : liveQuality.sharpnessLabel === "Cukup"
                                  ? "text-amber-300"
                                  : "text-rose-300"
                            }`}
                          />
                          <span>Fokus {liveQuality.sharpnessLabel}</span>
                        </span>
                        <button
                          onClick={() => setMirrorCamera((v) => !v)}
                          className="p-1 rounded-md hover:bg-white/20 transition-colors"
                          aria-label="Balik cermin kamera"
                        >
                          <FlipHorizontal className="w-4 h-4" />
                        </button>
                      </div>

                      {activeQualityWarning && (
                        <div className="text-[11px] text-amber-100 bg-amber-900/75 backdrop-blur-md px-3 py-1.5 rounded-lg text-center">
                          {liveQuality.lightingLabel !== "Optimal"
                            ? `Cahaya ${liveQuality.lightingLabel.toLowerCase()} — hadapkan wajah ke lampu putih atau jendela.`
                            : "Kamera agak buram — tahan posisi lebih stabil agar pori & noda terbaca tajam."}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Capture Shutter */}
                  <div className="absolute inset-x-0 bottom-0 pb-6 pt-12 bg-gradient-to-t from-black/80 to-transparent flex flex-col items-center gap-2.5">
                    {precisionMode === "multi" && (
                      <span className="text-xs font-semibold text-white bg-black/50 backdrop-blur-md px-3 py-1 rounded-lg">
                        Sudut: {activeAngle} ({Object.keys(anglePhotos).length}/3)
                      </span>
                    )}

                    <div className="flex items-center gap-4">
                      <button
                        onClick={handleCaptureCamera}
                        disabled={!cameraReady}
                        className="w-[72px] h-[72px] rounded-full border-4 border-white/95 p-1.5 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform disabled:opacity-50"
                        aria-label={`Ambil foto sudut ${activeAngle}`}
                      >
                        <span className="w-full h-full rounded-full bg-white block" />
                      </button>

                      {precisionMode === "multi" && anglePhotos.Depan && (
                        <button
                          onClick={() => {
                            stopCamera();
                            runAnalysis(anglePhotos);
                          }}
                          className="px-4 py-2 rounded-xl bg-[#F2484F] text-white text-xs font-semibold shadow-md hover:bg-[#D93840]"
                        >
                          Analisis Sekarang
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-white/90 font-medium text-center px-6">
                      {!cameraReady
                        ? "Menyiapkan kamera..."
                        : activeAngle === "Depan"
                          ? "Hadap lurus ke kamera tanpa senyum berlebih"
                          : activeAngle === "Pipi Kiri"
                            ? "Putar wajah sedikit ke kanan (tampilkan pipi kiri)"
                            : "Putar wajah sedikit ke kiri (tampilkan pipi kanan)"}
                    </p>
                  </div>
                </>
              ) : (
                <div className="w-full h-full bg-zinc-50 border-2 border-dashed border-zinc-300 rounded-3xl flex flex-col items-center justify-center p-6 sm:p-8 text-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-[#FDECEE] flex items-center justify-center text-[#F2484F]">
                    <Upload className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5 max-w-sm">
                    <h2 className="text-lg font-semibold text-zinc-900">
                      {precisionMode === "multi"
                        ? "Unggah 3 Sudut Wajah"
                        : "Unggah Foto Wajah Anda"}
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-500">
                      {precisionMode === "multi"
                        ? "Tambahkan foto depan, pipi kiri, dan pipi kanan untuk analisis silang paling teliti."
                        : "Gunakan foto tajam tanpa filter dengan cahaya merata."}
                    </p>
                  </div>

                  {cameraError && (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3.5 py-2 rounded-xl max-w-sm">
                      {cameraError}
                    </p>
                  )}

                  {precisionMode === "multi" ? (
                    <div className="w-full max-w-sm space-y-3">
                      <div className="grid grid-cols-3 gap-2.5">
                        {(["Depan", "Pipi Kiri", "Pipi Kanan"] as AngleKey[]).map((angle) => {
                          const has = anglePhotos[angle];
                          return (
                            <button
                              key={angle}
                              onClick={() => {
                                uploadTargetAngleRef.current = angle;
                                fileInputRef.current?.click();
                              }}
                              className={`aspect-[3/4] rounded-xl border overflow-hidden relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                                has
                                  ? "border-emerald-500 bg-emerald-50"
                                  : "border-zinc-300 bg-white hover:border-[#F2484F] text-zinc-600"
                              }`}
                            >
                              {has ? (
                                <>
                                  <img
                                    src={has.dataUrl}
                                    alt={angle}
                                    className="w-full h-full object-cover"
                                  />
                                  <span className="absolute bottom-1 inset-x-1 bg-black/65 text-white rounded py-0.5 text-[10px]">
                                    {angle}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-4 h-4 text-zinc-400" />
                                  <span>{angle}</span>
                                </>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        onClick={() => runAnalysis(anglePhotos)}
                        disabled={!anglePhotos.Depan}
                        className="w-full py-3 rounded-xl bg-[#F2484F] hover:bg-[#D93840] disabled:bg-zinc-300 text-white font-semibold text-sm transition-colors"
                      >
                        Mulai Analisis ({Object.keys(anglePhotos).length} Foto)
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        uploadTargetAngleRef.current = "Depan";
                        fileInputRef.current?.click();
                      }}
                      className="w-full max-w-xs px-5 py-3 rounded-xl bg-[#F2484F] hover:bg-[#D93840] text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Pilih Foto Depan</span>
                    </button>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileSelected(f, uploadTargetAngleRef.current);
                      e.target.value = "";
                    }}
                  />
                </div>
              )
            ) : (
              <>
                <img
                  src={capturedFront}
                  alt="Foto wajah yang dipindai"
                  className="w-full h-full object-cover"
                />

                {analyzing && (
                  <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center p-6">
                    <div className="relative w-full max-w-[300px] aspect-[3/4] flex items-center justify-center">
                      <span className="absolute top-0 left-0 w-9 h-9 border-t-[3px] border-l-[3px] border-white rounded-tl-xl" />
                      <span className="absolute top-0 right-0 w-9 h-9 border-t-[3px] border-r-[3px] border-white rounded-tr-xl" />
                      <span className="absolute bottom-0 left-0 w-9 h-9 border-b-[3px] border-l-[3px] border-white rounded-bl-xl" />
                      <span className="absolute bottom-0 right-0 w-9 h-9 border-b-[3px] border-r-[3px] border-white rounded-br-xl" />

                      <div className="absolute inset-x-2 top-0 h-full overflow-hidden rounded-xl pointer-events-none">
                        <div className="h-0.5 w-full bg-white/90 shadow-[0_0_16px_rgba(255,255,255,0.95)] animate-scan-beam" />
                      </div>

                      <div className="flex items-center gap-2.5 bg-black/55 backdrop-blur-md px-5 py-3 rounded-full">
                        {DOT_COLORS.map((color, i) => (
                          <span
                            key={color}
                            className="w-3.5 h-3.5 rounded-full animate-dot-bounce"
                            style={{
                              backgroundColor: color,
                              animationDelay: `${i * 0.14}s`,
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="mt-5 text-xs sm:text-sm font-medium text-white bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl text-center">
                      {ANALYSIS_STAGES[analysisStepIndex]}
                    </p>
                  </div>
                )}

                {!analyzing && analysis?.faceDetected && overlayMode === "spots" && (
                  <div className="absolute inset-0">
                    {visibleSpots.map((marker, idx) => {
                      const meta = SPOT_TYPE_META[marker.type];
                      const active = selectedSpotIdx === idx;
                      return (
                        <button
                          key={`${marker.label}-${idx}`}
                          onClick={() => setSelectedSpotIdx(active ? null : idx)}
                          style={{
                            left: `${Math.max(4, Math.min(96, marker.x))}%`,
                            top: `${Math.max(4, Math.min(96, marker.y))}%`,
                            borderColor: meta.color,
                            backgroundColor: active ? meta.color : meta.bg,
                          }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-transform ${
                            active ? "w-7 h-7 scale-125 shadow-lg z-20" : "w-5 h-5 hover:scale-125 z-10"
                          }`}
                          aria-label={`${meta.label}: ${marker.label}`}
                        />
                      );
                    })}

                    {selectedSpotIdx !== null && visibleSpots[selectedSpotIdx] && (
                      <div className="absolute left-4 right-4 bottom-4 bg-zinc-900/90 text-white backdrop-blur-md rounded-xl p-3.5 text-xs flex items-center justify-between gap-3 z-30">
                        <div>
                          <p className="font-semibold">
                            {SPOT_TYPE_META[visibleSpots[selectedSpotIdx].type].label} ·{" "}
                            <span className="capitalize">
                              {visibleSpots[selectedSpotIdx].severity}
                            </span>
                            {typeof visibleSpots[selectedSpotIdx].confidence === "number" && (
                              <span className="font-mono tabular-nums text-zinc-300">
                                {" "}
                                ({visibleSpots[selectedSpotIdx].confidence}% yakin)
                              </span>
                            )}
                          </p>
                          <p className="text-zinc-200 mt-0.5">
                            {visibleSpots[selectedSpotIdx].label}
                          </p>
                        </div>
                        <button
                          onClick={() => setSelectedSpotIdx(null)}
                          className="p-1 text-zinc-400 hover:text-white"
                          aria-label="Tutup detail titik"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {!analyzing && analysis?.faceDetected && overlayMode === "zones" && (
                  <div className="absolute inset-0">
                    {analysis.zoneAnalysis.map((zone) => {
                      const active = selectedZone?.zone === zone.zone;
                      return (
                        <button
                          key={zone.zone}
                          onClick={() => setSelectedZone(zone)}
                          style={{
                            left: `${Math.max(8, Math.min(92, zone.x))}%`,
                            top: `${Math.max(8, Math.min(92, zone.y))}%`,
                          }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-[11px] font-semibold backdrop-blur-md transition-all whitespace-nowrap border ${
                            active
                              ? "bg-[#F2484F] text-white border-white scale-110 z-20 shadow-lg"
                              : zone.visible
                                ? "bg-zinc-900/75 text-white border-white/60 hover:bg-zinc-900/90 z-10"
                                : "bg-zinc-700/65 text-zinc-200 border-white/30 z-10"
                          }`}
                        >
                          {zone.zone.split(" ")[0]} {zone.visible ? zone.score : "Tertutup"}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Multi-angle thumbnails under preview */}
          {precisionMode === "multi" && !capturedFront && mode === "camera" && (
            <div className="grid grid-cols-3 gap-2.5">
              {(["Depan", "Pipi Kiri", "Pipi Kanan"] as AngleKey[]).map((angle) => {
                const shot = anglePhotos[angle];
                const isCur = activeAngle === angle;
                return (
                  <button
                    key={angle}
                    onClick={() => setActiveAngle(angle)}
                    className={`rounded-xl border p-2 flex items-center gap-2 text-left text-xs transition-colors ${
                      isCur
                        ? "border-[#F2484F] bg-[#FDECEE]/60 text-zinc-900"
                        : "border-zinc-200 bg-white text-zinc-600"
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                        shot ? "bg-emerald-500 text-white" : "bg-zinc-100 text-zinc-500"
                      }`}
                    >
                      {shot ? <Check className="w-3 h-3" /> : angle[0]}
                    </span>
                    <span className="truncate font-medium">{angle}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Overlay controls & legend */}
          {!analyzing && analysis?.faceDetected && (
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 space-y-3">
              <div className="grid grid-cols-3 gap-1.5 bg-zinc-100 p-1 rounded-xl">
                {[
                  { id: "spots" as const, label: `Titik (${visibleSpots.length})` },
                  { id: "zones" as const, label: "5 Zona" },
                  { id: "clean" as const, label: "Foto Asli" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setOverlayMode(tab.id);
                      setSelectedSpotIdx(null);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      overlayMode === tab.id
                        ? "bg-white text-zinc-900 shadow-sm"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {overlayMode === "spots" && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-zinc-600">
                    {Object.entries(SPOT_TYPE_META).map(([k, v]) => (
                      <span key={k} className="inline-flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: v.color }}
                        />
                        {v.label}
                      </span>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      setSelectedSpotIdx(null);
                      setHighConfOnly((v) => !v);
                    }}
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors ${
                      highConfOnly
                        ? "border-[#F2484F] bg-[#FDECEE] text-[#D93840]"
                        : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    {highConfOnly ? "Keyakinan ≥75%" : "Semua Titik"}
                  </button>
                </div>
              )}
            </div>
          )}

          {!capturedFront && (
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-4 space-y-2.5">
              <label htmlFor="scan-notes" className="text-sm font-semibold text-zinc-900 block">
                Catatan Keluhan (Opsional)
              </label>
              <input
                id="scan-notes"
                type="text"
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                placeholder="Mis. bruntusan di dahi, kulit berminyak siang hari..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-[#F2484F]"
              />
            </div>
          )}
        </div>

        {/* RIGHT: Tips / Error / Results */}
        <div className="lg:col-span-6 space-y-5">
          {!capturedFront && !analyzing && (
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 space-y-5">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-zinc-900">
                  Panduan Agar Hasil Akurat Maksimal
                </h2>
                <p className="text-sm text-zinc-500">
                  Akurasi analisis foto sangat bergantung pada kualitas cahaya, fokus, dan ketiadaan filter.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  {
                    title: "Gunakan Mode 3 Sudut (Presisi)",
                    desc: "Foto depan, pipi kiri, dan pipi kanan membantu mendeteksi jerawat di rahang & pelipis yang tersembunyi.",
                  },
                  {
                    title: "Cahaya Putih Alami Merata",
                    desc: "Menghadap ke jendela atau lampu putih terang agar indeks kemerahan & flek tidak tergeser warna kuning.",
                  },
                  {
                    title: "Tanpa Makeup, Kacamata & Filter",
                    desc: "Sistem akan memberi peringatan otomatis bila beauty smoothing atau bedak tebal menutupi pori asli.",
                  },
                  {
                    title: "Fokus Tajam & Jarak 30–40 cm",
                    desc: "Pastikan indikator live kamera menampilkan Cahaya Optimal dan Fokus Tajam sebelum memotret.",
                  },
                ].map((tip, i) => (
                  <div key={tip.title} className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-lg bg-[#FDECEE] text-[#F2484F] font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                      0{i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">{tip.title}</p>
                      <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{tip.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-zinc-500">Siap menganalisis kulit Anda?</p>
                <button
                  onClick={() => {
                    if (mode === "upload") {
                      uploadTargetAngleRef.current = "Depan";
                      fileInputRef.current?.click();
                    } else {
                      setMode("upload");
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F2484F] hover:text-[#D93840]"
                >
                  <Upload className="w-4 h-4" />
                  <span>Unggah Foto Wajah</span>
                </button>
              </div>
            </div>
          )}

          {analysisError && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-start gap-3 text-rose-800">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <p className="text-sm font-semibold">Analisis Belum Berhasil</p>
                <p className="text-sm">{analysisError}</p>
                <div className="flex items-center gap-3 pt-1">
                  {anglePhotos.Depan && (
                    <button
                      onClick={() => runAnalysis(anglePhotos)}
                      className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                    >
                      Coba Lagi
                    </button>
                  )}
                  <button
                    onClick={handleRetake}
                    className="px-4 py-2 rounded-lg bg-white border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                  >
                    Ganti Foto
                  </button>
                </div>
              </div>
            </div>
          )}

          {analyzing && (
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-8 space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-zinc-900">
                  Menjalankan Analisis Presisi Tinggi...
                </h2>
                <p className="text-sm text-zinc-500">
                  Mencocokkan pengukuran piksel objektif dengan pemeriksaan visual mendalam per zona wajah.
                </p>
              </div>
              <div className="space-y-3">
                {ANALYSIS_STAGES.map((stage, i) => (
                  <div
                    key={stage}
                    className={`flex items-center gap-3 text-sm transition-opacity ${
                      i <= analysisStepIndex ? "text-zinc-900 opacity-100" : "text-zinc-400 opacity-60"
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                        i < analysisStepIndex
                          ? "bg-emerald-100 text-emerald-700"
                          : i === analysisStepIndex
                            ? "bg-[#FDECEE] text-[#F2484F]"
                            : "bg-zinc-100 text-zinc-400"
                      }`}
                    >
                      {i < analysisStepIndex ? <Check className="w-3 h-3" /> : i + 1}
                    </span>
                    <span>{stage}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!analyzing && analysis && !analysis.faceDetected && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2.5 text-amber-800">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <h2 className="text-base font-semibold">Wajah Tidak Terdeteksi Jelas</h2>
              </div>
              <p className="text-sm text-amber-900/90 leading-relaxed">{analysis.summary}</p>
              <p className="text-xs text-amber-800">{analysis.imageQuality.retakeAdvice}</p>
              <button
                onClick={handleRetake}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold transition-colors"
              >
                Ambil Foto Ulang
              </button>
            </div>
          )}

          {!analyzing && analysis && analysis.faceDetected && (
            <>
              {/* Dark Split Metrics Card matching PDF pages 4-5 */}
              <div className="rounded-3xl bg-[#1E2023] text-white p-6 space-y-5 shadow-sm">
                <div className="grid grid-cols-2 divide-x divide-white/15">
                  <div className="text-center pr-4">
                    <p className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-[#F96B3D]">
                      {analysis.primarySplit.bermasalahPercent}%
                    </p>
                    <p className="text-xs sm:text-sm text-zinc-300 mt-1">
                      {analysis.primarySplit.dominantLabel}
                    </p>
                  </div>
                  <div className="text-center pl-4">
                    <p className="text-4xl sm:text-5xl font-bold font-mono tabular-nums text-[#34D349]">
                      {analysis.primarySplit.mulusPercent}%
                    </p>
                    <p className="text-xs sm:text-sm text-zinc-300 mt-1">Mulus</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/10 text-center">
                  <div>
                    <p className="text-[11px] text-zinc-400">Jenis Kulit</p>
                    <p className="text-sm font-semibold mt-0.5">{analysis.skinType}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-400">Skor Kesehatan</p>
                    <p className="text-sm font-semibold font-mono tabular-nums mt-0.5">
                      {analysis.overallHealthScore}/100
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-400">Keyakinan Visual</p>
                    <p className="text-sm font-semibold font-mono tabular-nums mt-0.5">
                      {analysis.confidencePercent ?? 80}% · {analysis.confidenceLevel}
                    </p>
                  </div>
                </div>
              </div>

              {/* Warnings for Filter/Makeup, Bias Light, or Retake */}
              {(analysis.imageQuality.retakeRequired ||
                analysis.imageQuality.filterOrMakeupDetected ||
                analysis.imageQuality.lightingBiasWarning ||
                analysis.imageQuality.obstructionNote) && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2 text-xs text-amber-900">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Catatan Kalibrasi Foto</span>
                  </div>
                  {analysis.imageQuality.filterOrMakeupDetected && (
                    <p>
                      Terdeteksi kemungkinan filter halus/makeup yang menutupi sebagian tekstur pori asli. Untuk pembacaan paling akurat, gunakan foto wajah bersih tanpa filter.
                    </p>
                  )}
                  {analysis.imageQuality.lightingBiasWarning && (
                    <p>{analysis.imageQuality.lightingBiasWarning}</p>
                  )}
                  {analysis.imageQuality.obstructionNote && (
                    <p>{analysis.imageQuality.obstructionNote}</p>
                  )}
                  {analysis.imageQuality.retakeRequired && (
                    <p className="font-semibold text-amber-950">
                      Saran: {analysis.imageQuality.retakeAdvice}
                    </p>
                  )}
                </div>
              )}

              {/* Clinical Summary + Angles */}
              <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
                  <span>
                    Kualitas Foto: <strong className="text-zinc-900 font-mono tabular-nums">{analysis.imageQuality.score}/100</strong> ·{" "}
                    {analysis.imageQuality.lighting} · {analysis.imageQuality.focus}
                  </span>
                  <span>
                    Sudut: {analysis.analyzedAngles?.join(", ") || "Depan"}
                  </span>
                </div>
                <p className="text-sm text-zinc-700 leading-relaxed">{analysis.summary}</p>
              </div>

              {/* Objective Pixel Measurements Card */}
              {displayedPixelMetrics && (
                <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-zinc-900">
                      Pengukuran Piksel Objektif
                    </h3>
                    <span className="text-[11px] text-zinc-500">
                      Dihitung langsung dari piksel mentah
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    {[
                      { label: "Indeks Kemerahan", value: `${displayedPixelMetrics.erythemaIndex}`, hint: "Eritema" },
                      { label: "Kilap Minyak", value: `${displayedPixelMetrics.shineIndex}`, hint: "Sebum" },
                      { label: "Keseragaman", value: `${displayedPixelMetrics.evennessIndex}`, hint: "Tona kulit" },
                      { label: "Tekstur Kasar", value: `${displayedPixelMetrics.textureRoughness}`, hint: "Kontras mikro" },
                    ].map((pm) => (
                      <div key={pm.label} className="bg-zinc-50 rounded-xl p-3">
                        <p className="text-[11px] text-zinc-500">{pm.label}</p>
                        <p className="text-lg font-bold font-mono tabular-nums text-zinc-900 mt-0.5">
                          {pm.value}
                        </p>
                        <p className="text-[10px] text-zinc-400">{pm.hint}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Selected Zone Detail */}
              {selectedZone && (
                <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-zinc-900">
                      Zona {selectedZone.zone}
                    </h3>
                    <span className={`text-xs font-semibold font-mono tabular-nums ${severityTextClass(selectedZone.status)}`}>
                      {selectedZone.visible
                        ? `${selectedZone.score}/100 · ${selectedZone.status}`
                        : "Tertutup di foto"}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-zinc-700">
                    Fokus utama: {selectedZone.primaryConcern}
                    {typeof selectedZone.confidence === "number" && (
                      <span className="text-zinc-400 font-normal">
                        {" "}
                        · Keyakinan {selectedZone.confidence}%
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-zinc-600 leading-relaxed">{selectedZone.detail}</p>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {analysis.zoneAnalysis.map((z) => (
                      <button
                        key={z.zone}
                        onClick={() => {
                          setSelectedZone(z);
                          setOverlayMode("zones");
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                          selectedZone.zone === z.zone
                            ? "border-[#F2484F] bg-[#FDECEE] text-[#D93840]"
                            : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                        }`}
                      >
                        {z.zone.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Kandungan Skincare Preview */}
              <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 space-y-4">
                <h3 className="text-lg font-semibold text-zinc-900">Kandungan Skincare</h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {analysis.recommendedIngredients.map((ing) => (
                    <button
                      key={ing.name}
                      onClick={() => setShowIngredientDetail(true)}
                      className="flex flex-col items-center text-center gap-2 p-3.5 rounded-xl bg-zinc-50/80 hover:bg-[#FDECEE]/50 border border-zinc-100 transition-colors"
                    >
                      <IngredientIcon iconKey={ing.iconKey} />
                      <span className="text-xs font-medium text-zinc-900 leading-tight">
                        {ing.name}
                      </span>
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setShowIngredientDetail(true)}
                  className="w-full py-3 rounded-xl bg-[#FDECEE] hover:bg-[#fbd7db] text-[#D93840] font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Lihat Selengkapnya</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* 8 Detailed Clinical Metrics */}
              <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 space-y-4">
                <h3 className="text-base font-semibold text-zinc-900">
                  Rincian 8 Indikator Kulit
                </h3>

                <div className="space-y-4">
                  {analysis.detailedMetrics.map((m) => (
                    <div key={m.key} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-zinc-900">{m.label}</span>
                        <span className={`font-semibold font-mono tabular-nums ${severityTextClass(m.severity)}`}>
                          {m.score}/100 · {m.severity}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${severityBarClass(m.severity)} transition-all duration-500`}
                          style={{ width: `${Math.max(4, Math.min(100, m.score))}%` }}
                        />
                      </div>
                      <p className="text-xs text-zinc-500 leading-relaxed">{m.observation}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleSave}
                  className={`flex-1 min-h-[48px] px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                    savedRecordId
                      ? "bg-[#FDECEE] text-[#D93840] border border-[#F9B8BC]"
                      : "bg-white border border-zinc-300 hover:bg-zinc-50 text-zinc-900"
                  }`}
                >
                  {savedRecordId && <Check className="w-4 h-4" />}
                  <span>{savedRecordId ? "Tersimpan" : "Simpan Wajah"}</span>
                </button>
                <button
                  onClick={() => setShareOpen(true)}
                  className="sm:flex-none min-h-[48px] px-5 rounded-xl bg-white border border-zinc-300 hover:bg-zinc-50 text-zinc-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Bagikan</span>
                </button>
                <button
                  onClick={handleDoctorClick}
                  className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#F2484F] hover:bg-[#D93840] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Tanya AI</span>
                </button>
              </div>

              <p className="text-[11px] text-zinc-500 leading-relaxed">
                {analysis.disclaimer}
              </p>
            </>
          )}
        </div>
      </div>

      <ShareSheetModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        scanResult={analysis}
      />

      {showSavedToast && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4 pointer-events-none">
          <div className="bg-white/95 rounded-3xl px-10 py-8 shadow-xl border border-[#F9B8BC] flex flex-col items-center gap-3">
            <div className="w-20 h-20 rounded-full border-2 border-[#F2484F] flex items-center justify-center bg-[#FDECEE]">
              <Check className="w-10 h-10 text-[#F2484F]" strokeWidth={2.5} />
            </div>
            <p className="text-lg font-semibold text-[#F2484F]">Tersimpan</p>
          </div>
        </div>
      )}
    </div>
  );
}
