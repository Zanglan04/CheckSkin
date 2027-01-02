import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import {
  INDO_DAYS,
  INDO_MONTHS,
  SKINCARE_PRODUCTS,
  formatDateKey,
  formatIndoDate,
} from "../data/checkskinData";
import type { RoutineGroup, RoutineStep, SkincareProduct } from "../types";
import { ProductIllustration } from "./BrandMark";

interface RoutineViewProps {
  routines: RoutineGroup[];
  now: Date;
  todayKey: string;
  timeLabel: string;
  timeZoneLabel: string;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  onToggleStepComplete: (routineId: "morning" | "evening", stepId: string, dateKey: string) => void;
  onAddStep: (routineId: "morning" | "evening", step: Omit<RoutineStep, "id" | "completedByDate">) => void;
  onRemoveStep: (routineId: "morning" | "evening", stepId: string) => void;
  onClearRoutineSteps: (routineId: "morning" | "evening") => void;
  onBack: () => void;
}

type SubScreen =
  | { type: "overview" }
  | { type: "routine-detail"; routineId: "morning" | "evening" }
  | { type: "product-search"; routineId: "morning" | "evening" }
  | { type: "product-detail"; routineId: "morning" | "evening"; product: SkincareProduct };

function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function RoutineView({
  routines,
  now,
  todayKey,
  timeLabel,
  timeZoneLabel,
  selectedDateKey,
  onSelectDateKey,
  onToggleStepComplete,
  onAddStep,
  onRemoveStep,
  onClearRoutineSteps,
  onBack,
}: RoutineViewProps) {
  const [subScreen, setSubScreen] = useState<SubScreen>({ type: "overview" });
  const [editMode, setEditMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [productTab, setProductTab] = useState<"overview" | "ingredients">("overview");
  const [stepModalOpen, setStepModalOpen] = useState(false);
  const [customStepName, setCustomStepName] = useState("");
  const [justAddedNotice, setJustAddedNotice] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const dateInputRef = useRef<HTMLInputElement>(null);

  // Sync visible week if user jumps to another date or midnight rolls over
  const todayMidnight = useMemo(() => parseDateKey(todayKey), [todayKey]);

  const currentHour = now.getHours();
  const isMorningTimeNow = currentHour >= 4 && currentHour < 16;

  // Build 7-day rolling week synced to live todayKey + user's weekOffset
  const weekDays = useMemo(() => {
    const startOffset = weekOffset * 7 - 1;
    const list: Array<{
      key: string;
      date: Date;
      dayNum: number;
      dayName: string;
      isToday: boolean;
      isPast: boolean;
    }> = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(todayMidnight);
      d.setDate(todayMidnight.getDate() + startOffset + i);
      const key = formatDateKey(d);
      list.push({
        key,
        date: d,
        dayNum: d.getDate(),
        dayName: INDO_DAYS[d.getDay()],
        isToday: key === todayKey,
        isPast: key < todayKey,
      });
    }
    return list;
  }, [todayMidnight, todayKey, weekOffset]);

  // Keep weekOffset aligned if selectedDateKey falls outside visible range
  useEffect(() => {
    if (weekDays.length === 0) return;
    if (selectedDateKey < weekDays[0].key || selectedDateKey > weekDays[6].key) {
      const target = parseDateKey(selectedDateKey);
      const diffDays = Math.round(
        (target.getTime() - todayMidnight.getTime()) / 86_400_000
      );
      setWeekOffset(Math.floor((diffDays + 1) / 7));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDateKey, todayMidnight]);

  const monthRangeLabel = useMemo(() => {
    if (weekDays.length === 0) return "";
    const first = weekDays[0].date;
    const last = weekDays[6].date;
    const m1 = INDO_MONTHS[first.getMonth()];
    const y1 = first.getFullYear();
    const m2 = INDO_MONTHS[last.getMonth()];
    const y2 = last.getFullYear();
    if (m1 === m2 && y1 === y2) return `${m1} ${y1}`;
    if (y1 === y2) return `${m1} – ${m2} ${y1}`;
    return `${m1} ${y1} – ${m2} ${y2}`;
  }, [weekDays]);

  const selectedDateLabel = useMemo(() => {
    const target = parseDateKey(selectedDateKey);
    const diffDays = Math.round(
      (target.getTime() - todayMidnight.getTime()) / 86_400_000
    );
    const dayName = INDO_DAYS[target.getDay()];
    const dateStr = formatIndoDate(target);
    if (diffDays === 0) return { badge: "Hari ini", full: `Hari ini · ${dayName}, ${dateStr}`, heading: "Ceklis Cepat Hari Ini" };
    if (diffDays === 1) return { badge: "Besok", full: `Besok · ${dayName}, ${dateStr}`, heading: `Ceklis Besok (${dayName}, ${dateStr})` };
    if (diffDays === -1) return { badge: "Kemarin", full: `Kemarin · ${dayName}, ${dateStr}`, heading: `Ceklis Kemarin (${dayName}, ${dateStr})` };
    return { badge: dayName, full: `${dayName}, ${dateStr}`, heading: `Ceklis ${dayName}, ${dateStr}` };
  }, [selectedDateKey, todayMidnight]);

  const handleJumpToDate = (nextKey: string) => {
    if (!nextKey) return;
    onSelectDateKey(nextKey);
    const target = parseDateKey(nextKey);
    const diffDays = Math.round(
      (target.getTime() - todayMidnight.getTime()) / 86_400_000
    );
    setWeekOffset(Math.floor((diffDays + 1) / 7));
  };

  const { totalSteps, completedSteps, progressPercent } = useMemo(() => {
    let total = 0;
    let done = 0;
    routines.forEach((group) => {
      total += group.steps.length;
      group.steps.forEach((step) => {
        if (step.completedByDate[selectedDateKey]) done++;
      });
    });
    return {
      totalSteps: total,
      completedSteps: done,
      progressPercent: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [routines, selectedDateKey]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SKINCARE_PRODUCTS;
    return SKINCARE_PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.defaultStepLabel.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  // Sub-screen: Product Detail (PDF pages 29-38)
  if (subScreen.type === "product-detail") {
    const { product, routineId } = subScreen;
    const totalEwg =
      product.ewg.low + product.ewg.moderate + product.ewg.high + product.ewg.noData;
    const lowPct = totalEwg > 0 ? (product.ewg.low / totalEwg) * 100 : 0;
    const modPct = totalEwg > 0 ? (product.ewg.moderate / totalEwg) * 100 : 0;
    const highPct = totalEwg > 0 ? (product.ewg.high / totalEwg) * 100 : 0;

    return (
      <div className="space-y-6 pb-20 max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={() => setSubScreen({ type: "product-search", routineId })}
            className="w-10 h-10 rounded-full border border-zinc-200 bg-white flex items-center justify-center text-zinc-700 hover:bg-zinc-50 transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold text-zinc-900">Informasi produk</h1>
          <span className="w-10" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-white rounded-3xl border border-zinc-200/80 overflow-hidden">
          <div className="md:col-span-5 aspect-square md:aspect-auto min-h-[260px]">
            <ProductIllustration
              style={product.bottleStyle}
              tintColor={product.tintColor}
              label={product.name}
            />
          </div>

          <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div>
                <p className="text-xs text-zinc-500 font-medium">
                  {product.brand} · {product.category}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">
                  {product.name}
                </h2>
              </div>

              {/* Tabs: Tinjauan | Bahan-bahan */}
              <div className="inline-flex p-1 rounded-xl bg-zinc-100">
                <button
                  onClick={() => setProductTab("overview")}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    productTab === "overview"
                      ? "bg-[#FDECEE] text-[#D93840]"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  Tinjauan
                </button>
                <button
                  onClick={() => setProductTab("ingredients")}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    productTab === "ingredients"
                      ? "bg-[#FDECEE] text-[#D93840]"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  Bahan-bahan
                </button>
              </div>

              {productTab === "overview" ? (
                <div className="space-y-5">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900 mb-3">
                      Atribut Produk
                    </p>
                    <div className="grid grid-cols-3 gap-3 text-center">
                      {[
                        { ok: product.attributes.alcoholFree, label: "Bebas Alkohol" },
                        { ok: product.attributes.parabenFree, label: "Bebas Paraben" },
                        { ok: product.attributes.sulfateFree, label: "Bebas Sulfat" },
                      ].map((attr) => (
                        <div
                          key={attr.label}
                          className="rounded-xl border border-zinc-100 bg-zinc-50/80 p-3 space-y-1.5"
                        >
                          <ShieldCheck
                            className={`w-5 h-5 mx-auto ${
                              attr.ok ? "text-emerald-600" : "text-zinc-300"
                            }`}
                          />
                          <p className="text-[11px] font-medium text-zinc-700 leading-tight">
                            {attr.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-zinc-900">Manfaat Produk</p>
                    <p className="text-sm text-zinc-600 leading-relaxed">{product.description}</p>
                    <ul className="space-y-1.5 pt-1">
                      {product.benefits.map((b) => (
                        <li key={b} className="text-xs text-zinc-600 flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* EWG Safety Summary matching PDF page 30 */}
                  <div className="space-y-2.5">
                    <p className="text-sm font-semibold text-zinc-900">
                      Ringkasan keamanan EWG
                    </p>
                    <p className="text-xs text-zinc-500">
                      Distribusi bahan berdasarkan peringkat risiko keamanan bahan kosmetik
                    </p>

                    <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs text-zinc-700 pt-1 tabular-nums">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        {product.ewg.low} Risiko rendah
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                        {product.ewg.moderate} Risiko sedang
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
                        {product.ewg.noData} Tidak ada data
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                        {product.ewg.high} Berisiko tinggi
                      </span>
                    </div>

                    <div className="h-4 w-full rounded-full overflow-hidden flex bg-zinc-100 mt-2">
                      <div
                        className="bg-emerald-500 h-full flex items-center justify-center text-[10px] font-bold text-white font-mono tabular-nums"
                        style={{ width: `${lowPct}%` }}
                      >
                        {product.ewg.safePercent}%
                      </div>
                      <div className="bg-amber-400 h-full" style={{ width: `${modPct}%` }} />
                      <div className="bg-rose-500 h-full" style={{ width: `${highPct}%` }} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-zinc-900">Bahan Utama</p>
                    <ul className="divide-y divide-zinc-100">
                      {product.keyIngredients.map((ing) => (
                        <li key={ing.name} className="py-2.5 flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-zinc-900">{ing.name}</p>
                            <p className="text-xs text-zinc-500">{ing.function}</p>
                          </div>
                          <span
                            className={`text-[11px] font-medium shrink-0 ${
                              ing.risk === "low"
                                ? "text-emerald-600"
                                : ing.risk === "moderate"
                                  ? "text-amber-600"
                                  : "text-rose-600"
                            }`}
                          >
                            {ing.risk === "low"
                              ? "Aman"
                              : ing.risk === "moderate"
                                ? "Sedang"
                                : "Pantau"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
              {justAddedNotice === product.id ? (
                <button
                  onClick={() => setSubScreen({ type: "routine-detail", routineId })}
                  className="px-6 py-3 rounded-xl border border-[#F2484F] text-[#F2484F] font-semibold text-sm inline-flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Ditambahkan</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    setCustomStepName(product.defaultStepLabel);
                    setStepModalOpen(true);
                  }}
                  className="px-6 py-3 rounded-xl bg-[#F2484F] hover:bg-[#D93840] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambahkan</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Nama langkah Modal matching PDF pages 31-33 */}
        {stepModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-zinc-900">Nama langkah</h3>
                <button
                  onClick={() => setStepModalOpen(false)}
                  className="p-1 text-zinc-400 hover:text-zinc-900"
                  aria-label="Tutup modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <input
                type="text"
                autoFocus
                value={customStepName}
                onChange={(e) => setCustomStepName(e.target.value)}
                placeholder="Mis. Pembersih, Serum, Pelembap..."
                className="w-full px-3 py-2.5 border-b-2 border-zinc-200 focus:border-[#F2484F] text-sm focus:outline-none"
              />
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => setStepModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-zinc-300 text-zinc-700 font-medium text-sm hover:bg-zinc-50"
                >
                  Batal
                </button>
                <button
                  onClick={() => {
                    onAddStep(routineId, {
                      productId: product.id,
                      productName: product.name,
                      brand: product.brand,
                      stepLabel: customStepName.trim() || product.defaultStepLabel,
                      tintColor: product.tintColor,
                      bottleStyle: product.bottleStyle,
                    });
                    setStepModalOpen(false);
                    setJustAddedNotice(product.id);
                    window.setTimeout(() => {
                      setJustAddedNotice(null);
                      setSubScreen({ type: "routine-detail", routineId });
                    }, 600);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#F2484F] hover:bg-[#D93840] text-white font-semibold text-sm"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Sub-screen: Product Search (PDF pages 26-28)
  if (subScreen.type === "product-search") {
    const { routineId } = subScreen;
    return (
      <div className="space-y-6 pb-20 max-w-3xl mx-auto">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSubScreen({ type: "routine-detail", routineId })}
            className="w-10 h-10 rounded-full border border-zinc-200 bg-white flex items-center justify-center text-zinc-700 hover:bg-zinc-50"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-zinc-900">
              Tambahkan produk ke rutinitas
            </h1>
            <p className="text-xs text-zinc-500">
              Cari produk skincare dan periksa profil keamanan bahannya
            </p>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#F2484F] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari produk yang anda inginkan..."
            className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white border border-[#F2484F]/60 focus:border-[#F2484F] text-sm focus:outline-none shadow-xs"
          />
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200/80 divide-y divide-zinc-100 overflow-hidden">
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              onClick={() => {
                setProductTab("overview");
                setSubScreen({ type: "product-detail", routineId, product });
              }}
              className="w-full p-4 flex items-center gap-4 hover:bg-zinc-50 transition-colors text-left"
            >
              <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0">
                <ProductIllustration
                  style={product.bottleStyle}
                  tintColor={product.tintColor}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-zinc-900 truncate">
                  {product.name}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {product.brand} · {product.defaultStepLabel} · Skor EWG{" "}
                  <span className="font-mono tabular-nums text-emerald-600 font-semibold">
                    {product.ewg.safePercent}%
                  </span>
                </p>
              </div>
              <FlaskConical className="w-4 h-4 text-zinc-400 shrink-0" />
            </button>
          ))}
          {filteredProducts.length === 0 && (
            <div className="p-8 text-center text-sm text-zinc-500">
              Produk &ldquo;{searchQuery}&rdquo; belum ditemukan di katalog.
            </div>
          )}
        </div>
      </div>
    );
  }

  // Sub-screen: Routine Detail (PDF pages 25 & 39)
  if (subScreen.type === "routine-detail") {
    const group = routines.find((r) => r.id === subScreen.routineId);
    if (!group) return null;
    const isMorning = group.colorScheme === "amber";

    return (
      <div className="space-y-6 pb-20">
        <div
          className={`rounded-3xl p-6 text-white flex items-center justify-between gap-4 ${
            isMorning
              ? "bg-gradient-to-r from-amber-500 to-orange-500"
              : "bg-gradient-to-r from-violet-600 to-purple-600"
          }`}
        >
          <div className="flex items-center gap-3.5">
            <button
              onClick={() => {
                setEditMode(false);
                setSubScreen({ type: "overview" });
              }}
              className="w-10 h-10 rounded-full bg-white text-zinc-900 flex items-center justify-center hover:bg-zinc-100 transition-colors"
              aria-label="Kembali ke daftar rutinitas"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">{group.title}</h1>
              <p className="text-xs text-white/85 mt-0.5">
                {group.steps.length} langkah-langkah · {group.scheduleLabel}
              </p>
            </div>
          </div>

          <button
            onClick={() => setEditMode((v) => !v)}
            className="px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-sm font-semibold transition-colors whitespace-nowrap"
          >
            {editMode ? "Selesai" : "Edit"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {group.steps.map((step) => {
            const checked = Boolean(step.completedByDate[selectedDateKey]);
            return (
              <div
                key={step.id}
                className="rounded-2xl overflow-hidden border border-zinc-200/80 bg-white flex flex-col"
              >
                <div className="relative h-44 w-full">
                  <ProductIllustration
                    style={step.bottleStyle}
                    tintColor={step.tintColor}
                    label={step.productName}
                  />

                  {editMode ? (
                    <button
                      onClick={() => onRemoveStep(group.id, step.id)}
                      className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-white text-rose-600 border border-rose-200 flex items-center justify-center hover:bg-rose-50 shadow-xs"
                      aria-label={`Hapus ${step.productName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        onToggleStepComplete(group.id, step.id, selectedDateKey)
                      }
                      className={`absolute top-3 right-3 w-8 h-8 rounded-lg border-2 flex items-center justify-center transition-colors ${
                        checked
                          ? "bg-[#F2484F] border-[#F2484F] text-white"
                          : "bg-white/85 border-[#F2484F]/80 text-transparent hover:bg-white"
                      }`}
                      aria-label={`Tandai ${step.productName} selesai`}
                    >
                      <Check className="w-4 h-4" strokeWidth={3} />
                    </button>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <p className={`text-sm font-semibold leading-snug ${checked ? "text-zinc-400 line-through" : "text-zinc-900"}`}>
                    {step.productName}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-zinc-500">
                      {step.stepLabel}
                      {step.brand ? ` · ${step.brand}` : ""}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        step.source === "ai" ? "bg-violet-100 text-violet-700" : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {step.source === "ai" ? "Rekomendasi AI" : "Manual"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-zinc-200">
          <button
            onClick={() => {
              if (group.steps.length > 0) {
                onClearRoutineSteps(group.id);
              }
            }}
            disabled={group.steps.length === 0}
            className="px-5 py-3 rounded-xl border border-[#F9B8BC] text-[#D93840] hover:bg-[#FDECEE] font-semibold text-sm transition-colors disabled:opacity-40"
          >
            Hapus Semua Langkah
          </button>
          <button
            onClick={() => {
              setSearchQuery("");
              setSubScreen({ type: "product-search", routineId: group.id });
            }}
            className="px-6 py-3 rounded-xl bg-[#FDECEE] hover:bg-[#fbd5da] text-[#D93840] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Tambahkan langkah baru</span>
          </button>
        </div>
      </div>
    );
  }

  // Overview screen (PDF pages 24 & 40)
  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-full border border-zinc-200 bg-white flex items-center justify-center text-zinc-700 hover:bg-zinc-50"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-zinc-900">
              Rutinitas Harian
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 tabular-nums">
              {selectedDateLabel.full} · {completedSteps} dari {totalSteps} langkah selesai
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-white border border-zinc-200/80 rounded-xl px-4 py-2.5">
          <span className="text-sm font-semibold font-mono tabular-nums text-zinc-900">
            {progressPercent}%
          </span>
          <div className="w-28 h-2.5 rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#F2484F] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live Rolling Calendar with Week & Future Date Navigation */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-semibold text-zinc-900 truncate">
              {monthRangeLabel}
            </span>
            <span className="text-xs text-zinc-400 font-mono tabular-nums whitespace-nowrap">
              {timeLabel}{timeZoneLabel ? ` ${timeZoneLabel}` : ""}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              ref={dateInputRef}
              type="date"
              value={selectedDateKey}
              onChange={(e) => handleJumpToDate(e.target.value)}
              className="sr-only"
              aria-label="Pilih tanggal kalender"
              tabIndex={-1}
            />
            <button
              type="button"
              onClick={() => {
                const input = dateInputRef.current;
                if (!input) return;
                if (typeof input.showPicker === "function") {
                  input.showPicker();
                } else {
                  input.focus();
                  input.click();
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-xs font-medium text-zinc-700 cursor-pointer"
              title="Pilih tanggal di kalender"
            >
              <CalendarDays className="w-3.5 h-3.5 text-zinc-500" />
              <span className="hidden sm:inline">Pilih Tanggal</span>
            </button>

            {(weekOffset !== 0 || selectedDateKey !== todayKey) && (
              <button
                onClick={() => {
                  setWeekOffset(0);
                  onSelectDateKey(todayKey);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#FDECEE] text-[#D93840] hover:bg-[#fbd5da] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Hari Ini
              </button>
            )}

            <button
              onClick={() => setWeekOffset((w) => w - 1)}
              className="w-8 h-8 rounded-lg border border-zinc-200 hover:bg-zinc-50 flex items-center justify-center text-zinc-700"
              aria-label="Minggu sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setWeekOffset((w) => w + 1)}
              className="w-8 h-8 rounded-lg border border-zinc-200 hover:bg-zinc-50 flex items-center justify-center text-zinc-700"
              aria-label="Minggu selanjutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 overflow-x-auto">
          {weekDays.map((day) => {
            const active = day.key === selectedDateKey;
            const doneCount = routines.reduce(
              (acc, g) => acc + g.steps.filter((s) => s.completedByDate[day.key]).length,
              0
            );
            const allDone = totalSteps > 0 && doneCount >= totalSteps;
            const hasPartial = doneCount > 0 && doneCount < totalSteps;

            return (
              <button
                key={day.key}
                onClick={() => onSelectDateKey(day.key)}
                className={`min-h-[74px] rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-0.5 transition-colors border relative ${
                  active
                    ? "bg-zinc-900 text-white border-zinc-900 shadow-xs"
                    : day.isToday
                      ? "bg-[#FDECEE]/60 text-zinc-900 border-[#F9B8BC] hover:bg-[#FDECEE]"
                      : "bg-zinc-50/70 text-zinc-700 border-transparent hover:bg-zinc-100"
                }`}
              >
                <span className="text-base sm:text-lg font-bold font-mono tabular-nums leading-tight">
                  {day.dayNum}
                </span>
                <span
                  className={`text-[10px] sm:text-[11px] font-medium truncate max-w-full px-1 ${
                    active
                      ? "text-zinc-200"
                      : day.isToday
                        ? "text-[#D93840] font-semibold"
                        : "text-zinc-500"
                  }`}
                >
                  {day.isToday ? "Hari ini" : day.dayName.slice(0, 3)}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                    allDone
                      ? "bg-emerald-500"
                      : hasPartial
                        ? active
                          ? "bg-[#F9B8BC]"
                          : "bg-[#F2484F]"
                        : "bg-transparent"
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Morning & Evening Cards matching PDF page 24 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {routines.map((group) => {
          const isMorning = group.colorScheme === "amber";
          const doneCount = group.steps.filter(
            (s) => s.completedByDate[selectedDateKey]
          ).length;

          return (
            <button
              key={group.id}
              onClick={() => {
                setEditMode(false);
                setSubScreen({ type: "routine-detail", routineId: group.id });
              }}
              className={`rounded-3xl p-7 text-white text-left flex items-center justify-between gap-4 transition-transform hover:-translate-y-0.5 shadow-sm min-h-[144px] ${
                isMorning
                  ? "bg-gradient-to-br from-[#F59E0B] to-[#EA580C]"
                  : "bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9]"
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  {isMorning ? (
                    <Sun className="w-7 h-7 text-yellow-200 fill-yellow-200" />
                  ) : (
                    <Moon className="w-7 h-7 text-yellow-200 fill-yellow-200" />
                  )}
                </div>
                <div className="space-y-1.5 min-w-0">
                  <h2 className="text-xl font-bold truncate">{group.title}</h2>
                  <p className="text-sm text-white/85">
                    {group.scheduleLabel} · {doneCount}/{group.steps.length} selesai
                  </p>
                  {selectedDateKey === todayKey &&
                    ((isMorning && isMorningTimeNow) || (!isMorning && !isMorningTimeNow)) && (
                      <p className="text-[11px] font-semibold text-white/95">
                        Waktu aktif sekarang · {timeLabel}
                      </p>
                    )}
                </div>
              </div>

              <span className="text-xs sm:text-sm font-semibold text-white/95 whitespace-nowrap shrink-0">
                {group.steps.length} langkah
              </span>
            </button>
          );
        })}
      </div>

      {/* Quick Inline Checklist for Selected Day */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-zinc-900">
            {selectedDateLabel.heading}
          </h3>
          <button
            onClick={() =>
              setSubScreen({ type: "product-search", routineId: "morning" })
            }
            className="text-sm font-medium text-[#F2484F] hover:text-[#D93840] inline-flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Produk</span>
          </button>
        </div>

        <div className="divide-y divide-zinc-100">
          {routines.flatMap((group) =>
            group.steps.map((step) => {
              const checked = Boolean(step.completedByDate[selectedDateKey]);
              return (
                <button
                  key={`${group.id}-${step.id}`}
                  onClick={() =>
                    onToggleStepComplete(group.id, step.id, selectedDateKey)
                  }
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-zinc-50/60 px-2 -mx-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? "bg-[#F2484F] border-[#F2484F] text-white"
                          : "border-zinc-300 text-transparent"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium truncate ${checked ? "text-zinc-400 line-through" : "text-zinc-900"}`}>
                        {step.productName}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {group.id === "morning" ? "Pagi" : "Malam"} · {step.stepLabel}
                      </p>
                      <span
                        className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          step.source === "ai" ? "bg-violet-100 text-violet-700" : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {step.source === "ai" ? "Rekomendasi AI" : "Manual"}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
