import { useMemo, useState } from "react";
import { ArrowLeft, ExternalLink, Search, Share2, X } from "lucide-react";
import { ARTICLES } from "../data/checkskinData";
import type { Article, ArticleCategory } from "../types";
import { ShareSheetModal } from "./ShareSheetModal";

const CATEGORIES: ArticleCategory[] = [
  "Semua",
  "Jerawat",
  "Infeksi Kulit",
  "Perawatan Kulit",
  "Keamanan Bahan",
];

interface ArticlesViewProps {
  activeArticle: Article | null;
  onSelectArticle: (article: Article | null) => void;
  onNotify?: (msg: string) => void;
  onBack: () => void;
}

export function ArticlesView({
  activeArticle,
  onSelectArticle,
  onNotify,
  onBack,
}: ArticlesViewProps) {
  const [category, setCategory] = useState<ArticleCategory>("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [articleToShare, setArticleToShare] = useState<Article | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ARTICLES.filter((a) => {
      const matchCat = category === "Semua" || a.category === category;
      const matchQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.sourceName.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [category, searchQuery]);

  if (activeArticle) {
    return (
      <article className="max-w-3xl mx-auto space-y-6 pb-20">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 pb-4">
          <button
            onClick={() => onSelectArticle(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-zinc-900"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>

          <button
            onClick={() => setArticleToShare(activeArticle)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-800 transition-colors"
            aria-label="Bagikan artikel"
          >
            <Share2 className="w-4 h-4 text-[#F2484F]" />
            <span>Bagikan</span>
          </button>
        </div>

        <div className="space-y-3">
          <p className="text-xs text-zinc-500 font-medium">
            {activeArticle.category} · {activeArticle.readTime}
          </p>
          <h1
            className="text-2xl sm:text-3xl font-bold text-zinc-900 leading-tight tracking-tight"
            style={{ textWrap: "balance" }}
          >
            {activeArticle.title}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 flex flex-wrap items-center gap-1.5">
            <span>Disarikan dari</span>
            <a
              href={activeArticle.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#F2484F] hover:underline inline-flex items-center gap-1"
            >
              <span>{activeArticle.sourceName}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </p>
        </div>

        <div className="rounded-2xl overflow-hidden bg-zinc-100 aspect-[16/10]">
          <img
            src={activeArticle.imageUrl}
            alt={activeArticle.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 sm:p-8 space-y-6">
          {activeArticle.sections.map((section, idx) => (
            <div key={idx} className="space-y-3">
              {section.heading && (
                <h2 className="text-lg font-semibold text-zinc-900">
                  {section.heading}
                </h2>
              )}
              {section.paragraphs.map((p, pIdx) => (
                <p
                  key={pIdx}
                  className="text-[15px] text-zinc-700 leading-[1.75]"
                >
                  {p}
                </p>
              ))}
            </div>
          ))}

          {/* Source & Share footer */}
          <div className="pt-5 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <a
              href={activeArticle.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-zinc-800 hover:text-[#F2484F] transition-colors"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>Baca artikel asli di {activeArticle.sourceName}</span>
            </a>

            <button
              onClick={() => setArticleToShare(activeArticle)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F2484F] hover:bg-[#D93840] text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>Bagikan Artikel</span>
            </button>
          </div>
        </div>

        <ShareSheetModal
          open={Boolean(articleToShare)}
          onClose={() => setArticleToShare(null)}
          article={articleToShare}
          onNotify={onNotify}
        />
      </article>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-full border border-zinc-200 bg-white flex items-center justify-center text-zinc-700 hover:bg-zinc-50"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-900">Artikel</h1>
          <p className="text-xs sm:text-sm text-zinc-500">
            Ringkasan edukasi kulit dari sumber kesehatan terpercaya
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari topik, mis. retinol, sunscreen, fungal acne..."
            className="w-full h-11 pl-10 pr-10 rounded-xl border border-zinc-200 bg-white text-sm focus:outline-none focus:border-[#F2484F] transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="w-7 h-7 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors border ${
                    active
                      ? "border-[#F2484F] bg-[#FDECEE] text-[#D93840]"
                      : "border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <span className="hidden sm:inline text-xs text-zinc-400 whitespace-nowrap shrink-0">
            {filtered.length} artikel
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-zinc-200/80 divide-y divide-zinc-100 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-zinc-800">Artikel tidak ditemukan</p>
            <p className="text-xs text-zinc-500">
              Coba kata kunci lain atau pilih kategori Semua.
            </p>
          </div>
        ) : filtered.map((article) => (
          <div
            key={article.id}
            className="w-full p-4 sm:p-5 flex items-start gap-3 sm:gap-5 hover:bg-zinc-50/70 transition-colors group"
          >
            <button
              onClick={() => onSelectArticle(article)}
              className="flex-1 min-w-0 flex items-start gap-4 sm:gap-5 text-left"
            >
              <div className="w-24 h-20 sm:w-32 sm:h-24 rounded-xl overflow-hidden bg-zinc-100 shrink-0">
                <img
                  src={article.imageUrl}
                  alt={article.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="text-xs text-zinc-500">
                  {article.category} · {article.readTime}
                </p>
                <h2 className="text-sm sm:text-base font-semibold text-zinc-900 leading-snug group-hover:text-[#F2484F] transition-colors">
                  {article.title}
                </h2>
                <p className="hidden sm:block text-xs text-zinc-500 line-clamp-1">
                  {article.excerpt}
                </p>
                <p className="text-xs text-zinc-400 pt-0.5">
                  Sumber: {article.sourceName}
                </p>
              </div>
            </button>

            <button
              onClick={() => setArticleToShare(article)}
              className="w-9 h-9 rounded-xl border border-zinc-200 bg-white hover:border-[#F9B8BC] hover:bg-[#FDECEE] hover:text-[#F2484F] text-zinc-500 flex items-center justify-center shrink-0 transition-colors mt-1"
              aria-label={`Bagikan artikel ${article.title}`}
              title="Bagikan artikel"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <ShareSheetModal
        open={Boolean(articleToShare)}
        onClose={() => setArticleToShare(null)}
        article={articleToShare}
        onNotify={onNotify}
      />
    </div>
  );
}
