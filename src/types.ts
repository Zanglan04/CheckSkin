export type AppView =
  | "home"
  | "scan"
  | "routine"
  | "articles"
  | "doctor"
  | "profile";

export interface ImageQuality {
  score: number;
  lighting: "Optimal" | "Kurang Cahaya" | "Terlalu Terang" | "Tidak Merata";
  focus: "Tajam" | "Sedikit Buram" | "Buram";
  obstructionNote: string;
  retakeAdvice: string;
  filterOrMakeupDetected?: boolean;
  lightingBiasWarning?: string;
  retakeRequired?: boolean;
}

export interface PrimarySplit {
  bermasalahPercent: number;
  mulusPercent: number;
  dominantLabel: string;
}

export type SeverityLabel = "Baik" | "Ringan" | "Sedang" | "Perlu Perhatian";

export interface DetailedSkinMetric {
  key: "acne" | "pores" | "redness" | "pigmentation" | "texture" | "oiliness" | "hydration" | "radiance";
  label: string;
  score: number;
  severity: SeverityLabel;
  observation: string;
}

export interface ZoneAnalysisItem {
  zone: "Dahi" | "Pipi Kiri" | "Pipi Kanan" | "Hidung / T-Zone" | "Dagu";
  x: number;
  y: number;
  score: number;
  status: SeverityLabel;
  primaryConcern: string;
  detail: string;
  visible: boolean;
  confidence?: number;
}

export interface SpotMarker {
  x: number;
  y: number;
  type: "jerawat" | "kemerahan" | "bekas" | "pori" | "flek";
  severity: "ringan" | "sedang" | "tinggi";
  label: string;
  confidence?: number;
}

export interface RecommendedIngredient {
  name: string;
  iconKey: "filter" | "leaf" | "droplet" | "flower" | "shield" | "sparkles";
  benefitTag: string;
  matchReason: string;
  description: string;
  recommendedUsage: string;
  caution: string;
}

export interface AvoidIngredient {
  name: string;
  reason: string;
}

export interface RoutineSuggestionItem {
  step: string;
  focus: string;
  keyIngredient: string;
}

export interface SkinAnalysisResult {
  faceDetected: boolean;
  imageQuality: ImageQuality;
  primarySplit: PrimarySplit;
  overallHealthScore: number;
  skinType: "Berminyak" | "Kering" | "Kombinasi" | "Normal" | "Sensitif";
  undertone: "Warm" | "Cool" | "Neutral" | "Tidak Dapat Dipastikan";
  estimatedSkinAge: number;
  confidenceLevel: "Tinggi" | "Sedang" | "Rendah";
  confidencePercent?: number;
  analyzedAngles?: string[];
  summary: string;
  detailedMetrics: DetailedSkinMetric[];
  zoneAnalysis: ZoneAnalysisItem[];
  spotMarkers: SpotMarker[];
  recommendedIngredients: RecommendedIngredient[];
  avoidIngredients: AvoidIngredient[];
  suggestedRoutine: {
    morning: RoutineSuggestionItem[];
    evening: RoutineSuggestionItem[];
  };
  disclaimer: string;
}

export interface SavedScanRecord {
  id: string;
  createdAt: string;
  imageDataUrl: string;
  sideImages?: Array<{ angle: "Pipi Kiri" | "Pipi Kanan"; dataUrl: string }>;
  userNotes?: string;
  pixelMetrics?: {
    erythemaIndex: number;
    shineIndex: number;
    evennessIndex: number;
    textureRoughness: number;
    sharpness: number;
    brightness: number;
  };
  analysis: SkinAnalysisResult;
}

export interface EwgBreakdown {
  low: number;
  moderate: number;
  high: number;
  noData: number;
  safePercent: number;
}

export interface SkincareProduct {
  id: string;
  name: string;
  brand: string;
  defaultStepLabel: string;
  category: string;
  tintColor: string;
  accentColor: string;
  attributes: {
    alcoholFree: boolean;
    parabenFree: boolean;
    sulfateFree: boolean;
    fragranceFree?: boolean;
  };
  benefits: string[];
  ewg: EwgBreakdown;
  keyIngredients: Array<{
    name: string;
    risk: "low" | "moderate" | "high" | "noData";
    function: string;
  }>;
  description: string;
  bottleStyle: "tube" | "pump" | "dropper" | "jar" | "milk";
}

export interface RoutineStep {
  id: string;
  productId?: string;
  productName: string;
  brand?: string;
  stepLabel: string;
  tintColor: string;
  bottleStyle: SkincareProduct["bottleStyle"];
  completedByDate: Record<string, boolean>;
  source?: "ai" | "manual";
}

export interface RoutineGroup {
  id: "morning" | "evening";
  title: string;
  scheduleLabel: string;
  colorScheme: "amber" | "violet";
  steps: RoutineStep[];
}

export type ArticleCategory =
  | "Semua"
  | "Jerawat"
  | "Infeksi Kulit"
  | "Perawatan Kulit"
  | "Keamanan Bahan";

export interface ArticleSection {
  heading?: string;
  paragraphs: string[];
}

export interface Article {
  id: string;
  title: string;
  category: Exclude<ArticleCategory, "Semua">;
  date: string;
  readTime: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl: string;
  excerpt: string;
  sections: ArticleSection[];
}

export interface ChatMessageSource {
  url: string;
  title?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  time: string;
  imageDataUrl?: string;
  sources?: ChatMessageSource[];
}
