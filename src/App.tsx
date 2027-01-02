import { useEffect, useMemo, useRef, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  BookOpen,
  CalendarCheck,
  Home,
  ScanFace,
  Share2,
  User as UserIcon,
} from "lucide-react";
import { ARTICLES } from "./data/checkskinData";
import { useLiveNow } from "./hooks/useLiveNow";
import {
  auth,
  googleProvider,
  testConnection,
} from "./lib/firebase";
import {
  addUserRoutineStep,
  addUserRoutineSteps,
  clearUserRoutineSteps,
  deleteUserRoutineStep,
  deleteUserScan,
  ensureUserProfile,
  getUserProfile,
  loadUserChatMessages,
  loadUserRoutines,
  loadUserScans,
  saveUserChatMessage,
  saveUserRoutineLog,
  saveUserScan,
  updateUserDisplayName,
} from "./lib/firestoreStore";
import type { UserProfileDoc } from "./lib/firestoreStore";
import type {
  AppView,
  Article,
  ChatMessage,
  RoutineGroup,
  RoutineStep,
  SavedScanRecord,
  SkinAnalysisResult,
} from "./types";
import { CheckSkinLogo } from "./components/BrandMark";
import { AuthGateView } from "./components/AuthGateView";
import { HomeView } from "./components/HomeView";
import { FaceScannerView } from "./components/FaceScannerView";
import { RoutineView } from "./components/RoutineView";
import { DoctorChatView } from "./components/DoctorChatView";
import { ArticlesView } from "./components/ArticlesView";
import { ProfileHistoryView } from "./components/ProfileHistoryView";
import { ShareSheetModal } from "./components/ShareSheetModal";

function emptyRoutines(): RoutineGroup[] {
  return [
    {
      id: "morning",
      title: "Rutinitas pagi hari",
      scheduleLabel: "Setiap hari",
      colorScheme: "amber",
      steps: [],
    },
    {
      id: "evening",
      title: "Rutinitas malam hari",
      scheduleLabel: "Setiap hari",
      colorScheme: "violet",
      steps: [],
    },
  ];
}

type RoutinePeriod = "morning" | "evening";

function suggestedRoutineStep(
  stepName: string,
  keyIngredient: string,
  period: RoutinePeriod
): Omit<RoutineStep, "id" | "completedByDate"> {
  const lower = stepName.toLowerCase();
  const bottleStyle: RoutineStep["bottleStyle"] = lower.includes("sunscreen")
    ? "milk"
    : lower.includes("serum")
      ? "dropper"
      : lower.includes("pelembap") || lower.includes("moisturizer")
        ? "jar"
        : lower.includes("toner")
          ? "pump"
          : "tube";

  return {
    productName: `${stepName} (${keyIngredient})`,
    stepLabel: stepName,
    tintColor: period === "morning" ? "#FEF3C7" : "#EDE9FE",
    bottleStyle,
  };
}

function routineSuggestionKey(
  period: RoutinePeriod,
  stepLabel: string,
  productName: string
): string {
  return `${period}|${stepLabel.trim().toLowerCase()}|${productName.trim().toLowerCase()}`;
}

function getFirebaseAuthErrorCode(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }
  return "";
}

function getGoogleSignInErrorMessage(code: string): string {
  switch (code) {
    case "auth/unauthorized-domain":
      return "Domain situs belum diizinkan. Tambahkan domain Vercel di Firebase Authentication > Settings > Authorized domains.";
    case "auth/operation-not-allowed":
      return "Login Google belum aktif di Firebase Authentication > Sign-in method.";
    case "auth/popup-blocked":
      return "Popup Google diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.";
    case "auth/invalid-api-key":
      return "Konfigurasi Firebase tidak valid. Periksa API key aplikasi Firebase.";
    case "auth/invalid-oauth-client-id":
      return "Konfigurasi OAuth Google tidak valid. Periksa konfigurasi provider Google di Firebase.";
    case "auth/network-request-failed":
      return "Koneksi ke Firebase terputus. Periksa koneksi internet lalu coba lagi.";
    case "auth/account-exists-with-different-credential":
      return "Email ini sudah terdaftar dengan metode login lain.";
    default:
      return code
        ? `Login Google gagal (kode Firebase: ${code}).`
        : "Login Google gagal. Periksa konfigurasi Firebase dan coba lagi.";
  }
}

export default function App() {
  const liveNow = useLiveNow();
  const todayKey = liveNow.todayKey;
  const prevTodayKeyRef = useRef(todayKey);

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [authAction, setAuthAction] = useState<"login" | "register" | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const authFlowInProgressRef = useRef(false);

  const [view, setView] = useState<AppView>(() => {
    if (typeof window === "undefined") return "home";
    const id = new URLSearchParams(window.location.search).get("article");
    return id && ARTICLES.some((a) => a.id === id) ? "articles" : "home";
  });
  const [userName, setUserName] = useState<string>("Tamu");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userPhotoUrl, setUserPhotoUrl] = useState<string | null>(null);
  const [scans, setScans] = useState<SavedScanRecord[]>([]);
  const [routines, setRoutines] = useState<RoutineGroup[]>(() => emptyRoutines());
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  // Automatically follow midnight rollover if user was viewing "today"
  useEffect(() => {
    const prev = prevTodayKeyRef.current;
    if (prev !== todayKey) {
      setSelectedDateKey((cur) => (cur === prev ? todayKey : cur));
      prevTodayKeyRef.current = todayKey;
    }
  }, [todayKey]);

  const [activeArticle, setActiveArticle] = useState<Article | null>(() => {
    if (typeof window === "undefined") return null;
    const id = new URLSearchParams(window.location.search).get("article");
    return id ? ARTICLES.find((a) => a.id === id) || null : null;
  });
  const [scanToView, setScanToView] = useState<SavedScanRecord | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const loadAccountData = async (user: User, profile: UserProfileDoc): Promise<boolean> => {
    setAuthUser(user);
    setIsGuest(false);
    setDataLoading(true);
    setAuthError(null);
    setUserName(profile.displayName);
    setUserEmail(profile.email);
    setUserPhotoUrl(profile.photoURL || null);

    try {
      const [loadedScans, loadedRoutines, loadedChats] = await Promise.all([
        loadUserScans(user.uid),
        loadUserRoutines(user.uid),
        loadUserChatMessages(user.uid),
      ]);
      setScans(loadedScans);
      setRoutines(loadedRoutines);
      setChatMessages(loadedChats);
      return true;
    } catch (err) {
      console.error("Failed loading user data:", err);
      setAuthUser(null);
      setAuthError("Data akun gagal dimuat. Pastikan Firestore aktif dan rules sudah dipublikasikan.");
      try {
        await signOut(auth);
      } catch (signOutError) {
        console.error("Failed signing out after data load error:", signOutError);
      }
      return false;
    } finally {
      setDataLoading(false);
      setAuthReady(true);
    }
  };

  // Validate Firestore connectivity once on boot
  useEffect(() => {
    testConnection().catch(() => {});
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (authFlowInProgressRef.current) return;
      if (user) {
        setDataLoading(true);
        try {
          const profile = await getUserProfile(user.uid);
          if (!profile) {
            setAuthUser(null);
            setAuthError("Akun ini belum terdaftar di CheckSkin. Pilih Daftar dengan Google terlebih dahulu.");
            await signOut(auth);
            return;
          }
          await loadAccountData(user, profile);
        } catch (err) {
          console.error("Failed checking user registration:", err);
          setAuthUser(null);
          setAuthError("Tidak dapat memeriksa pendaftaran. Pastikan Firestore Database aktif dan rules sudah dipublikasikan.");
          try {
            await signOut(auth);
          } catch (signOutError) {
            console.error("Failed signing out after registration check error:", signOutError);
          }
        } finally {
          setDataLoading(false);
          setAuthReady(true);
        }
      } else {
        setAuthUser(null);
        setUserEmail(null);
        setUserPhotoUrl(null);
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const resetSessionState = (name = "Tamu") => {
    setUserName(name);
    setUserEmail(null);
    setUserPhotoUrl(null);
    setScans([]);
    setRoutines(emptyRoutines());
    setChatMessages([]);
    setScanToView(null);
    setActiveArticle(null);
    setView("home");
  };

  const handleGoogleAuth = async (mode: "login" | "register") => {
    setAuthError(null);
    setAuthAction(mode);
    authFlowInProgressRef.current = true;
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const user = credential.user;
      let profile: UserProfileDoc | null;

      try {
        profile = await getUserProfile(user.uid);
      } catch (err) {
        console.error("Failed checking Google account registration:", err);
        setAuthError("Tidak dapat memeriksa pendaftaran. Pastikan Firestore Database aktif dan rules sudah dipublikasikan.");
        await signOut(auth);
        setAuthUser(null);
        return;
      }

      if (mode === "login" && !profile) {
        setAuthError("Akun Google ini belum terdaftar. Pilih Daftar dengan Google terlebih dahulu.");
        await signOut(auth);
        setAuthUser(null);
        return;
      }

      if (mode === "register" && profile) {
        setAuthError("Akun Google ini sudah terdaftar. Silakan pilih Masuk dengan Google.");
        await signOut(auth);
        setAuthUser(null);
        return;
      }

      if (mode === "register") {
        try {
          profile = await ensureUserProfile(user);
        } catch (err) {
          console.error("Failed creating Google account profile:", err);
          setAuthError("Pendaftaran gagal menyimpan profil. Pastikan Firestore aktif dan rules sudah dipublikasikan.");
          await signOut(auth);
          setAuthUser(null);
          return;
        }
      }

      if (profile && await loadAccountData(user, profile)) {
        setView("home");
      }
    } catch (err: unknown) {
      const code = getFirebaseAuthErrorCode(err);
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        // User simply dismissed popup
      } else {
        setAuthError(getGoogleSignInErrorMessage(code));
      }
    } finally {
      authFlowInProgressRef.current = false;
      setAuthAction(null);
    }
  };

  const handleContinueAsGuest = () => {
    setAuthError(null);
    const linkedArticleId =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("article")
        : null;
    const linkedArticle = linkedArticleId
      ? ARTICLES.find((a) => a.id === linkedArticleId) || null
      : null;
    resetSessionState("Tamu");
    if (linkedArticle) {
      setActiveArticle(linkedArticle);
      setView("articles");
    }
    setIsGuest(true);
  };

  const handleLogout = async () => {
    if (authUser) {
      await signOut(auth).catch(() => {});
    }
    setIsGuest(false);
    resetSessionState("Tamu");
  };

  const latestScan = scans[0] || null;

  const {
    todayCompletedSteps,
    todayTotalSteps,
    todayProgressPercent,
    todayRoutineSummary,
  } = useMemo(() => {
    let total = 0;
    let done = 0;
    const lines: string[] = [];
    routines.forEach((group) => {
      const gTotal = group.steps.length;
      const gDone = group.steps.filter((s) => s.completedByDate[todayKey]).length;
      total += gTotal;
      done += gDone;
      if (gTotal > 0) {
        const names = group.steps.map((s) => `${s.stepLabel}${s.completedByDate[todayKey] ? " (selesai)" : " (belum)"}`).join(", ");
        lines.push(`${group.id === "morning" ? "Pagi" : "Malam"}: ${gDone}/${gTotal} [${names}]`);
      }
    });
    return {
      todayCompletedSteps: done,
      todayTotalSteps: total,
      todayProgressPercent: total > 0 ? Math.round((done / total) * 100) : 0,
      todayRoutineSummary:
        total > 0
          ? `${done}/${total} langkah selesai hari ini (${lines.join("; ")})`
          : "Belum ada langkah rutinitas yang ditambahkan hari ini.",
    };
  }, [routines, todayKey]);

  const navigate = (next: AppView) => {
    setView(next);
    if (next !== "articles") setActiveArticle(null);
    if (next !== "scan") setScanToView(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleUpdateUserName = async (nextName: string) => {
    setUserName(nextName);
    if (authUser) {
      try {
        const saved = await updateUserDisplayName(authUser.uid, nextName);
        setUserName(saved);
        showToast("Nama profil diperbarui");
      } catch {
        showToast("Gagal menyimpan nama ke akun");
      }
    }
  };

  const handleSaveScan = async (record: SavedScanRecord) => {
    // Immediate UI update
    setScans((prev) => {
      const exists = prev.some((s) => s.id === record.id);
      if (exists) {
        return prev.map((s) => (s.id === record.id ? record : s));
      }
      return [record, ...prev];
    });

    if (authUser) {
      try {
        await saveUserScan(authUser.uid, record);
      } catch {
        showToast("Gagal menyimpan scan ke cloud");
      }
    } else {
      showToast("Mode Tamu: hanya tampil sementara di sesi ini");
    }
  };

  const handleDeleteScan = async (id: string) => {
    setScans((prev) => prev.filter((s) => s.id !== id));
    if (authUser) {
      try {
        await deleteUserScan(authUser.uid, id);
        showToast("Riwayat scan dihapus");
      } catch {
        showToast("Gagal menghapus scan dari cloud");
      }
    } else {
      showToast("Riwayat sesi dihapus");
    }
  };

  const handleToggleStepComplete = async (
    routineId: "morning" | "evening",
    stepId: string,
    dateKey: string
  ) => {
    let nextCompletedIds: string[] = [];
    setRoutines((prev) => {
      const updated = prev.map((group) => {
        if (group.id !== routineId) return group;
        return {
          ...group,
          steps: group.steps.map((step) => {
            if (step.id !== stepId) return step;
            return {
              ...step,
              completedByDate: {
                ...step.completedByDate,
                [dateKey]: !step.completedByDate[dateKey],
              },
            };
          }),
        };
      });
      nextCompletedIds = updated.flatMap((g) =>
        g.steps.filter((s) => s.completedByDate[dateKey]).map((s) => s.id)
      );
      return updated;
    });

    if (authUser) {
      try {
        await saveUserRoutineLog(authUser.uid, dateKey, nextCompletedIds);
      } catch {
        showToast("Gagal memperbarui ceklis rutinitas");
      }
    }
  };

  const handleAddStep = async (
    routineId: "morning" | "evening",
    step: Omit<RoutineStep, "id" | "completedByDate">
  ) => {
    const newStep: RoutineStep = {
      ...step,
      source: step.source ?? "manual",
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      completedByDate: {},
    };
    setRoutines((prev) =>
      prev.map((group) =>
        group.id === routineId
          ? { ...group, steps: [...group.steps, newStep] }
          : group
      )
    );

    if (authUser) {
      try {
        await addUserRoutineStep(authUser.uid, routineId, newStep);
        showToast(`Disimpan ke rutinitas ${routineId === "morning" ? "pagi" : "malam"}`);
      } catch {
        showToast("Gagal menyimpan langkah ke cloud");
      }
    } else {
      showToast("Ditambahkan sementara (Mode Tamu)");
    }
  };

  const handleRemoveStep = async (routineId: "morning" | "evening", stepId: string) => {
    setRoutines((prev) =>
      prev.map((group) =>
        group.id === routineId
          ? { ...group, steps: group.steps.filter((s) => s.id !== stepId) }
          : group
      )
    );
    if (authUser) {
      try {
        await deleteUserRoutineStep(authUser.uid, stepId);
      } catch {
        showToast("Gagal menghapus langkah");
      }
    }
  };

  const handleClearRoutineSteps = async (routineId: "morning" | "evening") => {
    const ids = routines.find((g) => g.id === routineId)?.steps.map((s) => s.id) || [];
    setRoutines((prev) =>
      prev.map((group) =>
        group.id === routineId ? { ...group, steps: [] } : group
      )
    );
    if (authUser && ids.length > 0) {
      try {
        await clearUserRoutineSteps(authUser.uid, ids);
        showToast("Daftar langkah dikosongkan");
      } catch {
        showToast("Gagal mengosongkan rutinitas");
      }
    } else {
      showToast("Daftar langkah dikosongkan");
    }
  };

  const handleAskDoctorWithScan = (record: SavedScanRecord) => {
    handleSaveScan(record);
    setView("doctor");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleMessageCreated = async (msg: ChatMessage) => {
    if (!authUser) return;
    try {
      await saveUserChatMessage(authUser.uid, msg);
    } catch {
      // Quiet log handled inside handleFirestoreError
    }
  };

  const handleApplySuggestedRoutine = async (
    suggestion: SkinAnalysisResult["suggestedRoutine"]
  ): Promise<boolean> => {
    const recommendationCount = suggestion.morning.length + suggestion.evening.length;
    if (recommendationCount === 0) {
      showToast("AI belum memberikan rekomendasi rutinitas untuk scan ini.");
      return false;
    }

    const existingKeys = new Set<string>();
    routines.forEach((group) => {
      group.steps.forEach((step) => {
        existingKeys.add(routineSuggestionKey(group.id, step.stepLabel, step.productName));
      });
    });

    const additions: Array<{ period: RoutinePeriod; step: RoutineStep }> = [];
    const addSuggestions = (
      period: RoutinePeriod,
      items: SkinAnalysisResult["suggestedRoutine"]["morning"]
    ) => {
      items.forEach((item) => {
        const stepDetails = suggestedRoutineStep(item.step, item.keyIngredient, period);
        const key = routineSuggestionKey(period, stepDetails.stepLabel, stepDetails.productName);
        if (existingKeys.has(key)) return;
        existingKeys.add(key);
        additions.push({
          period,
          step: {
            ...stepDetails,
            source: "ai",
            id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            completedByDate: {},
          },
        });
      });
    };
    addSuggestions("morning", suggestion.morning);
    addSuggestions("evening", suggestion.evening);

    if (additions.length === 0) {
      showToast("Rekomendasi scan ini sudah ada di rutinitas Anda.");
      return true;
    }

    if (authUser) {
      try {
        await addUserRoutineSteps(authUser.uid, additions);
      } catch (err) {
        console.error("Failed saving AI-generated routine:", err);
        const message = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
        showToast(
          message.includes("permission-denied") || message.includes("missing or insufficient permissions")
            ? "Firestore menolak penyimpanan. Publikasikan firestore.rules terbaru, lalu coba lagi."
            : "Gagal menyimpan rekomendasi. Periksa koneksi lalu coba lagi."
        );
        return false;
      }
    }

    setRoutines((prev) =>
      prev.map((group) => {
        const newSteps = additions
          .filter((addition) => addition.period === group.id)
          .map((addition) => addition.step);
        return newSteps.length ? { ...group, steps: [...group.steps, ...newSteps] } : group;
      })
    );

    const morningCount = additions.filter((addition) => addition.period === "morning").length;
    const eveningCount = additions.length - morningCount;
    showToast(
      authUser
        ? `Tersimpan: ${morningCount} langkah pagi, ${eveningCount} langkah malam.`
        : `Ditambahkan sementara: ${morningCount} langkah pagi, ${eveningCount} langkah malam.`
    );
    return true;
  };

  // Loading state before Firebase resolves auth status
  if (!authReady || dataLoading) {
    return (
      <div className="min-h-screen bg-[#F8F8FA] flex flex-col items-center justify-center gap-4">
        <CheckSkinLogo size={44} showWordmark wordmarkClassName="text-xl font-bold text-zinc-900" />
        <p className="text-sm text-zinc-500">
          {dataLoading ? "Memuat data akun Anda..." : "Menyiapkan CheckSkin..."}
        </p>
      </div>
    );
  }

  // Entry gate when neither signed in nor explicitly continuing as guest
  if (!authUser && !isGuest) {
    return (
      <AuthGateView
        onGoogleLogin={() => void handleGoogleAuth("login")}
        onGoogleRegister={() => void handleGoogleAuth("register")}
        onContinueAsGuest={handleContinueAsGuest}
        loadingAction={authAction}
        error={authError}
      />
    );
  }

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: "home", label: "Beranda" },
    { id: "routine", label: "Rutinitas" },
    { id: "articles", label: "Artikel" },
    { id: "doctor", label: "Chat AI" },
    { id: "profile", label: isGuest ? "Profil" : "Riwayat" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8FA] text-zinc-900">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-zinc-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            onClick={() => navigate("home")}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2484F] rounded-lg"
            aria-label="CheckSkin Beranda"
          >
            <CheckSkinLogo size={28} showWordmark />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? "border-[#F2484F] text-zinc-900 font-semibold"
                      : "border-transparent text-zinc-500 hover:text-zinc-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShareOpen(true)}
              className="w-10 h-10 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 inline-flex items-center justify-center transition-colors shrink-0"
              aria-label="Bagikan CheckSkin"
              title="Bagikan CheckSkin"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setScanToView(null);
                navigate("scan");
              }}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <ScanFace className="w-4 h-4" />
              <span>Pindai Wajah</span>
            </button>
          </div>
        </div>
      </header>

      {/* Subtle Guest Notice Strip (unsaved session) */}
      {isGuest && (
        <div className="bg-amber-50 border-b border-amber-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3 text-xs text-amber-900">
            <span className="truncate">
              <strong>Mode Tamu:</strong> Data tidak disimpan dan akan terhapus saat halaman dimuat ulang.
            </span>
            <button
              onClick={() => void handleGoogleAuth("login")}
              disabled={authAction !== null}
              className="font-semibold text-[#D93840] hover:underline whitespace-nowrap shrink-0"
            >
              Masuk Google
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12">
        {view === "home" && (
          <HomeView
            userName={userName}
            now={liveNow.now}
            timeLabel={liveNow.timeLabel}
            timeZoneLabel={liveNow.timeZoneLabel}
            latestScan={latestScan}
            todayProgressPercent={todayProgressPercent}
            todayCompletedSteps={todayCompletedSteps}
            todayTotalSteps={todayTotalSteps}
            onNavigate={navigate}
            onOpenArticle={(article) => {
              setActiveArticle(article);
              setView("articles");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onStartDoctorChat={() => navigate("doctor")}
            onOpenLatestScan={() => {
              if (latestScan) {
                setScanToView(latestScan);
                setView("scan");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
          />
        )}

        {view === "scan" && (
          <FaceScannerView
            key={scanToView?.id || "new-scan"}
            initialRecord={scanToView}
            onSaveScan={handleSaveScan}
            onAskDoctor={handleAskDoctorWithScan}
            onApplySuggestedRoutine={handleApplySuggestedRoutine}
            onBack={() => navigate("home")}
          />
        )}

        {view === "routine" && (
          <RoutineView
            routines={routines}
            now={liveNow.now}
            todayKey={todayKey}
            timeLabel={liveNow.timeLabel}
            timeZoneLabel={liveNow.timeZoneLabel}
            selectedDateKey={selectedDateKey}
            onSelectDateKey={setSelectedDateKey}
            onToggleStepComplete={handleToggleStepComplete}
            onAddStep={handleAddStep}
            onRemoveStep={handleRemoveStep}
            onClearRoutineSteps={handleClearRoutineSteps}
            onBack={() => navigate("home")}
          />
        )}

        {view === "articles" && (
          <ArticlesView
            activeArticle={activeArticle}
            onSelectArticle={setActiveArticle}
            onNotify={showToast}
            onBack={() => navigate("home")}
          />
        )}

        {view === "doctor" && (
          <DoctorChatView
            userName={userName}
            latestScan={latestScan}
            todayRoutineSummary={todayRoutineSummary}
            timeZone={liveNow.timeZone}
            messages={chatMessages}
            onMessagesChange={setChatMessages}
            onMessageCreated={handleMessageCreated}
            onBack={() => navigate("home")}
          />
        )}

        {view === "profile" && (
          <ProfileHistoryView
            isGuest={isGuest}
            userName={userName}
            userEmail={userEmail}
            userPhotoUrl={userPhotoUrl}
            onUpdateUserName={handleUpdateUserName}
            onGoogleLogin={() => void handleGoogleAuth("login")}
            onLogout={handleLogout}
            authLoading={authAction !== null}
            scans={scans}
            onOpenScan={(record) => {
              setScanToView(record);
              setView("scan");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onDeleteScan={handleDeleteScan}
            onStartNewScan={() => {
              setScanToView(null);
              navigate("scan");
            }}
            onBack={() => navigate("home")}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi utama"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200 px-2 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 items-center h-16 max-w-md mx-auto">
          <button
            onClick={() => navigate("home")}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] ${
              view === "home" ? "text-[#F2484F]" : "text-zinc-500"
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-medium">Beranda</span>
          </button>

          <button
            onClick={() => navigate("routine")}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] ${
              view === "routine" ? "text-[#F2484F]" : "text-zinc-500"
            }`}
          >
            <CalendarCheck className="w-5 h-5" />
            <span className="text-[10px] font-medium">Rutinitas</span>
          </button>

          <button
            onClick={() => {
              setScanToView(null);
              navigate("scan");
            }}
            className="flex items-center justify-center -mt-6"
            aria-label="Pindai Wajah"
          >
            <span
              className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg border-4 border-white transition-transform active:scale-95 ${
                view === "scan" ? "bg-[#F2484F] text-white" : "bg-zinc-900 text-white"
              }`}
            >
              <ScanFace className="w-6 h-6" />
            </span>
          </button>

          <button
            onClick={() => navigate("articles")}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] ${
              view === "articles" ? "text-[#F2484F]" : "text-zinc-500"
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[10px] font-medium">Artikel</span>
          </button>

          <button
            onClick={() => navigate("profile")}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] ${
              view === "profile" ? "text-[#F2484F]" : "text-zinc-500"
            }`}
          >
            <UserIcon className="w-5 h-5" />
            <span className="text-[10px] font-medium">
              {isGuest ? "Profil" : "Riwayat"}
            </span>
          </button>
        </div>
      </nav>

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}

      <ShareSheetModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        onNotify={showToast}
      />
    </div>
  );
}
