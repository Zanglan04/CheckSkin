import { useMemo, useState } from "react";
import {
  ArrowRight,
  Camera,
  ChevronRight,
  MessageCircle,
} from "lucide-react";
import {
  ARTICLES,
  CHECKSKIN_ASSETS,
  INDO_DAYS,
  formatIndoDate,
  getGreetingByHour,
} from "../data/checkskinData";
import type {
  AppView,
  Article,
  ArticleCategory,
  SavedScanRecord,
} from "../types";

const HOME_CATEGORIES: ArticleCategory[] = [
  "Semua",
  "Jerawat",
  "Infeksi Kulit",
  "Perawatan Kulit",
  "Keamanan Bahan",
];

interface HomeViewProps {
  userName: string;
  now: Date;
  timeLabel: string;
  timeZoneLabel: string;
  latestScan: SavedScanRecord | null;
  todayProgressPercent: number;
  todayCompletedSteps: number;
  todayTotalSteps: number;
  onNavigate: (view: AppView) => void;
  onOpenArticle: (article: Article) => void;
  onStartDoctorChat: () => void;
  onOpenLatestScan: () => void;
}

export function HomeView({
  userName,
  now,
  timeLabel,
  timeZoneLabel,
  latestScan,
  todayProgressPercent,
  todayCompletedSteps,
  todayTotalSteps,
  onNavigate,
  onOpenArticle,
  onStartDoctorChat,
  onOpenLatestScan,
}: HomeViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ArticleCategory>("Semua");
  const greeting = getGreetingByHour(now.getHours());
  const dayName = INDO_DAYS[now.getDay()];
  const fullDate = formatIndoDate(now);

  const filteredArticles = useMemo(() => {
    if (selectedCategory === "Semua") return ARTICLES.slice(0, 4);
    return ARTICLES.filter((a) => a.category === selectedCategory);
  }, [selectedCategory]);

  const savedRangeText = useMemo(() => {
    if (!latestScan) return "Belum ada pindaian wajah tersimpan";
    const d = new Date(latestScan.createdAt);
    return `Tersimpan ${formatIndoDate(d)}`;
  }, [latestScan]);

  return (
    <div className="space-y-10 pb-8">
      {/* Hero Greeting */}
      <section className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div className="space-y-1.5">
          <h1
            className="text-3xl sm:text-4xl lg:text-[42px] font-medium tracking-tight text-zinc-900 leading-[1.12]"
            style={{ textWrap: "balance" }}
          >
            Hello <span className="font-bold">{userName},</span>
          </h1>
          <p className="text-base text-zinc-500">
            Scan wajah anda dalam sekali seminggu untuk memantau kesehatan kulit secara akurat.
          </p>
        </div>

        <button
          onClick={() => onNavigate("scan")}
          className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-[#F2484F] hover:bg-[#D93840] text-white font-semibold text-sm transition-colors shadow-sm shrink-0 whitespace-nowrap"
        >
          <Camera className="w-4 h-4" />
          <span>Pindai Wajah Sekarang</span>
        </button>
      </section>

      {/* Wajah Saya + Today Card (adapted from PDF page 1 for desktop grid) */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-900">Wajah Saya</h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Face Preview Card */}
          <div
            onClick={latestScan ? onOpenLatestScan : () => onNavigate("scan")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (latestScan) onOpenLatestScan();
                else onNavigate("scan");
              }
            }}
            className="lg:col-span-6 group relative rounded-2xl overflow-hidden bg-stone-200 min-h-[280px] sm:min-h-[310px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2484F]"
          >
            <img
              src={latestScan?.imageDataUrl || CHECKSKIN_ASSETS.samplePortrait}
              alt={
                latestScan
                  ? "Foto pindaian wajah terbaru Anda"
                  : "Ilustrasi potret referensi untuk pindai wajah"
              }
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1 text-white">
                <p className="text-xs text-white/80 font-medium">
                  {latestScan ? "Pindaian Terbaru" : "Belum Ada Pindaian"}
                </p>
                <p className="text-lg font-semibold leading-snug">
                  {latestScan ? savedRangeText : "Mulai pindai wajah pertama Anda"}
                </p>
                {latestScan && (
                  <p className="text-xs text-white/85 tabular-nums">
                    {latestScan.analysis.primarySplit.mulusPercent}% Mulus ·{" "}
                    {latestScan.analysis.primarySplit.bermasalahPercent}%{" "}
                    {latestScan.analysis.primarySplit.dominantLabel} · Skor{" "}
                    {latestScan.analysis.overallHealthScore}/100
                  </p>
                )}
              </div>

              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white shrink-0 whitespace-nowrap group-hover:translate-x-0.5 transition-transform">
                {latestScan ? "Lihat Analisis" : "Mulai Scan"}
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* Right Column: Date Greeting + Quick Stats + Doctor Chat CTA */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            <div className="flex-1 bg-white rounded-2xl border border-zinc-200/80 p-6 sm:p-7 flex flex-col justify-between">
              <div className="space-y-1">
                <p className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-tight">
                  {greeting}
                </p>
                <p className="text-xl sm:text-2xl font-medium text-[#F2484F]">
                  {dayName}
                </p>
                <p className="text-sm text-zinc-500 pt-0.5 tabular-nums">
                  {fullDate} · {timeLabel}{timeZoneLabel ? ` ${timeZoneLabel}` : ""}
                </p>
              </div>

              <div className="mt-6 pt-5 border-t border-zinc-100 grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-zinc-500">Jenis Kulit</p>
                  <p className="text-sm sm:text-base font-semibold text-zinc-900 mt-0.5 truncate">
                    {latestScan ? latestScan.analysis.skinType : "Belum Dicek"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Skor Kulit</p>
                  <p className="text-sm sm:text-base font-semibold text-zinc-900 mt-0.5 font-mono tabular-nums">
                    {latestScan ? `${latestScan.analysis.overallHealthScore}/100` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Rutinitas</p>
                  <p className="text-sm sm:text-base font-semibold text-zinc-900 mt-0.5 font-mono tabular-nums">
                    {todayProgressPercent}%
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={onStartDoctorChat}
              className="w-full min-h-[56px] px-6 py-4 rounded-2xl bg-[#F2484F] hover:bg-[#D93840] text-white font-semibold text-base flex items-center justify-center gap-3 transition-colors shadow-sm"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Chat AI</span>
            </button>
          </div>
        </div>
      </section>

      {/* Rutinitas Harian Strip (matching PDF page 1) */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-900">Rutinitas</h2>

        <button
          onClick={() => onNavigate("routine")}
          className="w-full bg-white hover:bg-zinc-50/70 transition-colors rounded-2xl border border-zinc-200/80 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#FDECEE] flex items-center justify-center shrink-0">
              <svg
                width="26"
                height="26"
                viewBox="0 0 28 28"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <circle cx="14" cy="14" r="10.5" stroke="#F2484F" strokeWidth="1.6" />
                <line x1="14" y1="3.5" x2="14" y2="24.5" stroke="#F2484F" strokeWidth="1.6" />
                <path d="M14 9C11 9 9.5 11.5 9.5 14C9.5 16.5 11 19 14 19" stroke="#F2484F" strokeWidth="1.4" />
                <path d="M14 9C17 9 18.5 11.5 18.5 14C18.5 16.5 17 19 14 19" stroke="#F2484F" strokeWidth="1.4" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-base sm:text-lg font-semibold text-zinc-900">
                Rutinitas Harian
              </p>
              <p className="text-xs sm:text-sm text-zinc-500 mt-0.5 tabular-nums">
                {todayCompletedSteps} dari {todayTotalSteps} langkah selesai hari ini
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold font-mono tabular-nums text-zinc-900 w-10 text-right">
                {todayProgressPercent}%
              </span>
              <div className="w-28 sm:w-36 h-2.5 rounded-full bg-zinc-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#F2484F] transition-all duration-300"
                  style={{ width: `${todayProgressPercent}%` }}
                />
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-zinc-400" />
          </div>
        </button>
      </section>

      {/* Artikel Section (matching PDF page 1 & 41) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-zinc-900">Artikel</h2>
          <button
            onClick={() => onNavigate("articles")}
            className="text-sm font-medium text-[#F2484F] hover:text-[#D93840] transition-colors whitespace-nowrap shrink-0"
          >
            Lihat semua
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {HOME_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors border ${
                  active
                    ? "border-[#F2484F] bg-[#FDECEE] text-[#D93840]"
                    : "border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900 hover:border-zinc-300"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredArticles.map((article) => (
            <button
              key={article.id}
              onClick={() => onOpenArticle(article)}
              className="group bg-white rounded-2xl border border-zinc-200/80 overflow-hidden text-left flex flex-col transition-shadow hover:shadow-md"
            >
              <div className="aspect-[4/3] w-full bg-zinc-100 overflow-hidden">
                <img
                  src={article.imageUrl}
                  alt={article.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs text-zinc-500">
                    {article.category} · {article.readTime}
                  </p>
                  <h3 className="text-sm font-semibold text-zinc-900 leading-snug line-clamp-2 group-hover:text-[#F2484F] transition-colors">
                    {article.title}
                  </h3>
                </div>
                <p className="text-xs text-zinc-400">{article.date}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
