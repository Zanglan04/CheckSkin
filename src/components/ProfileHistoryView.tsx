import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  GitCompare,
  LogOut,
  Trash2,
  UserRound,
} from "lucide-react";
import { formatIndoDate } from "../data/checkskinData";
import type { SavedScanRecord } from "../types";

interface ProfileHistoryViewProps {
  isGuest: boolean;
  userName: string;
  userEmail?: string | null;
  userPhotoUrl?: string | null;
  onUpdateUserName: (name: string) => void;
  onGoogleLogin: () => void;
  onLogout: () => void;
  authLoading?: boolean;
  scans: SavedScanRecord[];
  onOpenScan: (record: SavedScanRecord) => void;
  onDeleteScan: (id: string) => void;
  onStartNewScan: () => void;
  onBack: () => void;
}

export function ProfileHistoryView({
  isGuest,
  userName,
  userEmail,
  userPhotoUrl,
  onUpdateUserName,
  onGoogleLogin,
  onLogout,
  authLoading,
  scans,
  onOpenScan,
  onDeleteScan,
  onStartNewScan,
  onBack,
}: ProfileHistoryViewProps) {
  const [nameInput, setNameInput] = useState(userName);
  const [savedNotice, setSavedNotice] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    setNameInput(userName);
  }, [userName]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const scanA = scans.find((s) => s.id === compareIds[0]);
  const scanB = scans.find((s) => s.id === compareIds[1]);

  return (
    <div className="space-y-8 pb-20">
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
            Profil &amp; Riwayat Scan
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500">
            {isGuest
              ? "Mode Tamu — riwayat tidak disimpan permanen"
              : "Kelola akun Google dan pantau perkembangan kulit Anda"}
          </p>
        </div>
      </div>

      {/* Account Status Card */}
      <section className="bg-white rounded-2xl border border-zinc-200/80 p-6 space-y-5">
        {isGuest ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 shrink-0">
                <UserRound className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-semibold text-zinc-900">
                  Anda sedang menggunakan Mode Tamu
                </p>
                <p className="text-xs sm:text-sm text-zinc-500 leading-relaxed max-w-lg">
                  Data pindai wajah, rutinitas, dan riwayat Chat AI <strong>tidak disimpan</strong> dan akan hilang saat halaman dimuat ulang. Masuk dengan Google untuk menyimpan riwayat secara permanen.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                onClick={onGoogleLogin}
                disabled={authLoading}
                className="px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors whitespace-nowrap"
              >
                {authLoading ? "Menghubungkan..." : "Masuk dengan Google"}
              </button>
              <button
                onClick={onLogout}
                className="px-4 py-2.5 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium text-sm transition-colors whitespace-nowrap"
              >
                Keluar
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-100">
              <div className="flex items-center gap-3.5 min-w-0">
                {userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-zinc-200 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#FDECEE] flex items-center justify-center text-[#F2484F] font-bold text-lg shrink-0">
                    {userName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-base font-semibold text-zinc-900 truncate">
                    {userName}
                  </p>
                  <p className="text-xs text-zinc-500 truncate">{userEmail}</p>
                </div>
              </div>

              <button
                onClick={onLogout}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-zinc-700 font-medium text-sm transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="flex-1 space-y-2">
                <label htmlFor="profile-name" className="text-sm font-semibold text-zinc-900 block">
                  Nama Panggilan
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={60}
                  className="w-full max-w-sm px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-[#F2484F]"
                />
              </div>
              <button
                onClick={() => {
                  const clean = nameInput.trim();
                  if (!clean) return;
                  onUpdateUserName(clean);
                  setSavedNotice(true);
                  window.setTimeout(() => setSavedNotice(false), 1600);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#F2484F] hover:bg-[#D93840] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors shrink-0"
              >
                {savedNotice && <Check className="w-4 h-4" />}
                <span>{savedNotice ? "Tersimpan" : "Simpan Nama"}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Side-by-side comparison when 2 scans selected */}
      {scanA && scanB && (
        <section className="bg-white rounded-3xl border border-zinc-200/80 p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <GitCompare className="w-5 h-5 text-[#F2484F]" />
              <h2 className="text-lg font-semibold text-zinc-900">
                Perbandingan Kondisi Kulit
              </h2>
            </div>
            <button
              onClick={() => setCompareIds([])}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
            >
              Reset
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[scanA, scanB].map((s, idx) => (
              <div key={s.id} className="space-y-2.5">
                <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-zinc-100">
                  <img
                    src={s.imageDataUrl}
                    alt={`Scan ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs font-semibold text-zinc-900">
                  {formatIndoDate(new Date(s.createdAt))}
                </p>
                <p className="text-xs text-zinc-500 font-mono tabular-nums">
                  Mulus {s.analysis.primarySplit.mulusPercent}% · Skor{" "}
                  {s.analysis.overallHealthScore}/100
                </p>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-zinc-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            {[
              {
                label: "Skor Kesehatan",
                delta: scanB.analysis.overallHealthScore - scanA.analysis.overallHealthScore,
                suffix: " poin",
              },
              {
                label: "Area Mulus",
                delta: scanB.analysis.primarySplit.mulusPercent - scanA.analysis.primarySplit.mulusPercent,
                suffix: "%",
              },
              {
                label: "Jerawat/Masalah",
                delta:
                  scanB.analysis.primarySplit.bermasalahPercent -
                  scanA.analysis.primarySplit.bermasalahPercent,
                suffix: "%",
                invertGood: true,
              },
              {
                label: "Usia Visual Kulit",
                delta: scanB.analysis.estimatedSkinAge - scanA.analysis.estimatedSkinAge,
                suffix: " th",
                invertGood: true,
              },
            ].map((item) => {
              const positive = item.delta > 0;
              const isGood = item.invertGood ? item.delta < 0 : item.delta > 0;
              return (
                <div key={item.label} className="bg-zinc-50 rounded-xl p-3">
                  <p className="text-[11px] text-zinc-500">{item.label}</p>
                  <p
                    className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
                      item.delta === 0
                        ? "text-zinc-600"
                        : isGood
                          ? "text-emerald-600"
                          : "text-rose-600"
                    }`}
                  >
                    {positive ? `+${item.delta}` : item.delta}
                    {item.suffix}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Saved Scans Gallery */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              {isGuest
                ? `Riwayat Sesi Ini (${scans.length})`
                : `Riwayat Pindai Wajah (${scans.length})`}
            </h2>
            {scans.length >= 2 && (
              <p className="text-xs text-zinc-500">
                Pilih 2 riwayat untuk melihat perbandingan perubahan skor kulit.
              </p>
            )}
          </div>
          <button
            onClick={onStartNewScan}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FDECEE] hover:bg-[#fbd5da] text-[#D93840] font-semibold text-sm transition-colors"
          >
            <Camera className="w-4 h-4" />
            <span>Pindai Baru</span>
          </button>
        </div>

        {scans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-10 text-center space-y-3">
            <p className="text-base font-semibold text-zinc-900">
              Belum ada pindaian tersimpan
            </p>
            <p className="text-sm text-zinc-500 max-w-md mx-auto">
              {isGuest
                ? "Hasil scan di mode Tamu hanya tampil selama sesi ini dan tidak tersimpan ke akun."
                : "Pindai wajah Anda lalu tekan tombol \"Simpan Wajah\" untuk melacak perkembangan kulit setiap minggu."}
            </p>
            <button
              onClick={onStartNewScan}
              className="mt-2 px-6 py-3 rounded-xl bg-[#F2484F] hover:bg-[#D93840] text-white font-semibold text-sm"
            >
              Mulai Pindai Wajah
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {scans.map((scan) => {
              const selected = compareIds.includes(scan.id);
              return (
                <div
                  key={scan.id}
                  className={`bg-white rounded-2xl border overflow-hidden flex flex-col transition-colors ${
                    selected ? "border-[#F2484F] ring-2 ring-[#F2484F]/20" : "border-zinc-200/80"
                  }`}
                >
                  <button
                    onClick={() => onOpenScan(scan)}
                    className="aspect-[4/3] w-full bg-zinc-100 overflow-hidden relative group"
                  >
                    <img
                      src={scan.imageDataUrl}
                      alt={`Pindaian ${formatIndoDate(new Date(scan.createdAt))}`}
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-zinc-900">
                        {formatIndoDate(new Date(scan.createdAt))}
                      </p>
                      <p className="text-xs text-zinc-500 font-mono tabular-nums">
                        {scan.analysis.primarySplit.mulusPercent}% Mulus ·{" "}
                        {scan.analysis.primarySplit.bermasalahPercent}%{" "}
                        {scan.analysis.primarySplit.dominantLabel}
                      </p>
                      <p className="text-xs text-zinc-500">
                        Kulit {scan.analysis.skinType} · Skor {scan.analysis.overallHealthScore}/100
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100">
                      {scans.length >= 2 ? (
                        <button
                          onClick={() => toggleCompare(scan.id)}
                          className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                            selected
                              ? "bg-[#F2484F] text-white"
                              : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                          }`}
                        >
                          {selected ? "Dipilih" : "Bandingkan"}
                        </button>
                      ) : (
                        <button
                          onClick={() => onOpenScan(scan)}
                          className="text-xs font-semibold text-[#F2484F] hover:text-[#D93840]"
                        >
                          Lihat Detail
                        </button>
                      )}

                      <button
                        onClick={() => onDeleteScan(scan.id)}
                        className="p-2 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        aria-label="Hapus riwayat pindaian"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
