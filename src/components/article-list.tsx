"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ArticleCard } from "./article-card";
import { ArticleCardList } from "./article-card-list";
import { ArticleModal } from "./article-modal";
import { useArticles } from "@/hooks/use-articles";
import type { ArticlesQuery, ArticleWithState } from "@/types";
import { useLanguage } from "@/contexts/language-context";

const PER_PAGE = 9;

interface ArticleListProps {
  query: ArticlesQuery;
  emptyMessage?: string;
  viewMode?: "grid" | "list";
}

export function ArticleList({ query, emptyMessage, viewMode = "grid" }: ArticleListProps) {
  const { data, isLoading, isError, error } = useArticles(query);
  const { t } = useLanguage();
  const defaultEmpty = emptyMessage ?? t("list_empty");
  const [page, setPage] = useState(1);
  const [selectedArticle, setSelectedArticle] = useState<ArticleWithState | null>(null);

  if (isLoading) {
    return viewMode === "grid" ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: PER_PAGE }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl overflow-hidden animate-pulse aspect-square"
            style={{
              border: "1px solid rgba(255, 45, 120, 0.15)",
              background: "#1e1e30",
            }}
          >
            <div className="w-full h-full bg-[#141422]" />
          </div>
        ))}
      </div>
    ) : (
      <div className="flex flex-col gap-4">
        {Array.from({ length: PER_PAGE }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl overflow-hidden animate-pulse h-28"
            style={{
              border: "1px solid rgba(255, 45, 120, 0.15)",
              background: "#1e1e30",
            }}
          >
            <div className="w-full h-full bg-[#141422]" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-12 text-[#ff4444] text-sm">
        {error instanceof Error ? error.message : "Erro ao carregar artigos."}
      </div>
    );
  }

  const allArticles = data?.pages.flatMap((p) => p.articles) ?? [];

  if (!allArticles.length) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
        <div className="text-4xl">📭</div>
        <p className="text-[#a098b0] text-sm max-w-xs">{defaultEmpty}</p>
      </div>
    );
  }

  const totalPages = Math.ceil(allArticles.length / PER_PAGE);
  const start = (page - 1) * PER_PAGE;
  const visible = allArticles.slice(start, start + PER_PAGE);

  function getPageNumbers(): (number | "...")[] {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages: (number | "...")[] = [1];
    if (page > 3) pages.push("...");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
  }

  return (
    <>
      <div>
        {viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((article) => (
              <ArticleCard key={article.id} article={article} onOpen={setSelectedArticle} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {visible.map((article) => (
              <ArticleCardList key={article.id} article={article} onOpen={setSelectedArticle} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-12 flex justify-center items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="w-10 h-10 flex items-center justify-center rounded border border-[#302840]/30 text-[#a098b0] hover:border-[#ff2d78] hover:text-[#ff2d78] transition-colors disabled:opacity-30 disabled:hover:border-[#302840]/30 disabled:hover:text-[#a098b0]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {getPageNumbers().map((p, i) =>
              p === "..." ? (
                <span key={`dots-${i}`} className="text-[#a098b0] px-2 font-label">
                  ...
                </span>
              ) : (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={
                    p === page
                      ? "w-10 h-10 flex items-center justify-center rounded bg-[#ff2d78] text-white font-label font-bold shadow-[0_0_12px_rgba(255,45,120,0.4)]"
                      : "w-10 h-10 flex items-center justify-center rounded border border-[#302840]/30 text-[#a098b0] hover:border-[#ff2d78] hover:text-[#ff2d78] transition-colors font-label"
                  }
                >
                  {p}
                </button>
              )
            )}

            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="w-10 h-10 flex items-center justify-center rounded border border-[#302840]/30 text-[#a098b0] hover:border-[#ff2d78] hover:text-[#ff2d78] transition-colors disabled:opacity-30 disabled:hover:border-[#302840]/30 disabled:hover:text-[#a098b0]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Modal lives here — never unmounts when article leaves the list */}
      <ArticleModal
        article={selectedArticle}
        open={!!selectedArticle}
        onClose={() => setSelectedArticle(null)}
      />
    </>
  );
}
