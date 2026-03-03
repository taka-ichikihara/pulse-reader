"use client";

import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { ArticleCard } from "./article-card";
import { useArticles } from "@/hooks/use-articles";
import type { ArticlesQuery } from "@/types";
import { useLanguage } from "@/contexts/language-context";

interface ArticleListProps {
  query: ArticlesQuery;
  emptyMessage?: string;
}

export function ArticleList({ query, emptyMessage }: ArticleListProps) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, error } =
    useArticles(query);
  const { t } = useLanguage();
  const defaultEmpty = emptyMessage ?? t("list_empty");

  const loaderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = loaderRef.current;
    if (!el || !hasNextPage) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: "300px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border bg-card overflow-hidden animate-pulse">
            <div className="w-full aspect-video bg-muted" />
            <div className="p-3 space-y-2">
              <div className="h-3 bg-muted rounded w-1/3" />
              <div className="h-4 bg-muted rounded w-full" />
              <div className="h-4 bg-muted rounded w-4/5" />
              <div className="h-3 bg-muted rounded w-full" />
              <div className="h-3 bg-muted rounded w-2/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-12 text-destructive text-sm">
        {error instanceof Error ? error.message : "Erro ao carregar artigos."}
      </div>
    );
  }

  const allArticles = data?.pages.flatMap((p) => p.articles) ?? [];

  if (!allArticles.length) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
        <div className="text-4xl">📭</div>
        <p className="text-muted-foreground text-sm max-w-xs">{defaultEmpty}</p>
      </div>
    );
  }

  return (
    <div>
      {/* Grid 3 colunas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {allArticles.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>

      {/* Infinite scroll sentinel */}
      <div ref={loaderRef} className="py-8 flex justify-center">
        {isFetchingNextPage && (
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        )}
        {!hasNextPage && allArticles.length > 0 && (
          <p className="text-xs text-muted-foreground">{t("list_end")}</p>
        )}
      </div>
    </div>
  );
}
