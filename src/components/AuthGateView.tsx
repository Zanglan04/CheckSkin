import { ArrowRight, Lock, UserRound } from "lucide-react";
import { CHECKSKIN_ASSETS } from "../data/checkskinData";
import { CheckSkinLogo } from "./BrandMark";

interface AuthGateViewProps {
  onGoogleLogin: () => void;
  onGoogleRegister: () => void;
  onContinueAsGuest: () => void;
  loadingAction: "login" | "register" | null;
  error: string | null;
}

export function AuthGateView({
  onGoogleLogin,
  onGoogleRegister,
  onContinueAsGuest,
  loadingAction,
  error,
}: AuthGateViewProps) {
  return (
    <div className="min-h-screen bg-[#F8F8FA] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl bg-white rounded-3xl border border-zinc-200/80 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        {/* Visual Editorial Side */}
        <div className="md:col-span-6 relative min-h-[260px] md:min-h-[520px] bg-stone-200">
          <img
            src={CHECKSKIN_ASSETS.samplePortrait}
            alt="CheckSkin Analisis Kulit Wajah"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white space-y-2">
            <p className="text-xs font-medium text-white/80">
              Analisis Kulit Wajah Berbasis AI
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight tracking-tight" style={{ textWrap: "balance" }}>
              Kenali kondisi kulit Anda dengan lebih jelas setiap minggu.
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Pindai per zona, pantau rutinitas harian, cek keamanan bahan, dan tanya Asisten AI CheckSkin.
            </p>
          </div>
        </div>

        {/* Auth Choice Side */}
        <div className="md:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <CheckSkinLogo size={36} showWordmark wordmarkClassName="text-xl font-bold tracking-tight text-zinc-900" />

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">
                Selamat Datang
              </h1>
              <p className="text-sm text-zinc-500 leading-relaxed">
                Daftar untuk pengguna baru atau masuk ke akun yang sudah terdaftar dengan Google. Data Anda akan tersimpan aman di cloud.
              </p>
            </div>

            {error && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 leading-relaxed">
                {error}
              </div>
            )}

            <div className="space-y-3 pt-1">
              <button
                onClick={onGoogleLogin}
                disabled={loadingAction !== null}
                className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-3 transition-colors shadow-xs"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.73 0 3.29.6 4.51 1.77l3.38-3.38C17.85 1.53 15.17.5 12 .5 7.36.5 3.37 3.16 1.44 7.03l3.94 3.06C6.32 7.22 8.93 5.04 12 5.04z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.31h6.45c-.28 1.49-1.12 2.76-2.39 3.61l3.69 2.86c2.16-1.99 3.74-4.92 3.74-8.51z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.38 14.09A7.18 7.18 0 0 1 5 12c0-.73.13-1.43.38-2.09L1.44 6.85A11.48 11.48 0 0 0 .5 12c0 1.85.44 3.6 1.24 5.15l3.64-3.06z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23.5c3.17 0 5.84-1.05 7.78-2.85l-3.69-2.86c-1.05.71-2.4 1.13-4.09 1.13-3.07 0-5.68-2.18-6.62-5.05l-3.94 3.06C3.37 20.84 7.36 23.5 12 23.5z"
                  />
                </svg>
                <span>{loadingAction === "login" ? "Menghubungkan..." : "Masuk dengan Google"}</span>
              </button>

              <button
                onClick={onGoogleRegister}
                disabled={loadingAction !== null}
                className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-300 disabled:opacity-60 text-zinc-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <UserRound className="w-4 h-4 text-zinc-600" />
                <span>{loadingAction === "register" ? "Mendaftarkan..." : "Daftar dengan Google"}</span>
              </button>

              <button
                onClick={onContinueAsGuest}
                disabled={loadingAction !== null}
                className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-300 text-zinc-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <UserRound className="w-4 h-4 text-zinc-600" />
                <span>Lanjutkan sebagai Tamu</span>
                <ArrowRight className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-zinc-100 space-y-2 text-xs text-zinc-500">
            <div className="flex items-start gap-2">
              <Lock className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Mode Tamu:</strong> Anda tetap bisa mencoba pindai wajah, rutinitas, dan Chat AI, namun data <strong>tidak disimpan</strong> dan akan terhapus otomatis saat halaman ditutup atau dimuat ulang.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
