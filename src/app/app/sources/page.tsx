"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Plus, RefreshCw, Rss, Trash2 } from "lucide-react";
import { useSources, useAddSource, useRefreshSource, useDeleteSource } from "@/hooks/use-sources";
import { formatRelativeDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/language-context";

export default function SourcesPage() {
  const { data: sources, isLoading } = useSources();
  const addSource = useAddSource();
  const refreshSource = useRefreshSource();
  const deleteSource = useDeleteSource();
  const { t } = useLanguage();

  const [feedUrl, setFeedUrl] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    try {
      await addSource.mutateAsync({ feed_url: feedUrl.trim() });
      setFeedUrl("");
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Failed to add source");
    }
  }

  async function handleRefresh(id: string) {
    setRefreshingId(id);
    try {
      await refreshSource.mutateAsync(id);
    } finally {
      setRefreshingId(null);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-5">
        <Rss className="w-5 h-5 text-primary" />
        <h1 className="text-xl font-semibold">{t("nav_sources")}</h1>
      </div>

      {/* Add source form */}
      <form onSubmit={handleAdd} className="mb-6">
        <div className="flex gap-2">
          <input
            type="url"
            required
            value={feedUrl}
            onChange={(e) => setFeedUrl(e.target.value)}
            placeholder={t("sources_add_placeholder")}
            className="flex-1 px-3 py-2 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            disabled={addSource.isPending}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
          >
            {addSource.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {t("sources_add_btn")}
          </button>
        </div>
        {addError && (
          <p className="mt-2 text-sm text-destructive">{addError}</p>
        )}
      </form>

      {/* Sources list */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : !sources?.length ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          {t("sources_empty")}
        </div>
      ) : (() => {
        const totalPages = Math.ceil(sources.length / PAGE_SIZE);
        const page = Math.min(currentPage, totalPages);
        const paginated = sources.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
        return (
        <>
        <div className="space-y-2">
          {paginated.map((source) => (
            <div
              key={source.id}
              className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card"
            >
              {/* Status dot */}
              <div
                className={cn(
                  "w-2 h-2 rounded-full flex-shrink-0",
                  source.status === "ok" && "bg-green-500",
                  source.status === "error" && "bg-destructive",
                  source.status === "pending" && "bg-yellow-500"
                )}
                title={source.status === "error" ? (source.last_error ?? "Error") : source.status}
              />

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {source.title ?? source.feed_url}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {source.feed_url}
                  {source.last_fetched_at && (
                    <> · {t("sources_updated")} {formatRelativeDate(source.last_fetched_at)}</>
                  )}
                  {" · "}{t("sources_every")} {source.fetch_interval_minutes}m
                </p>
                {source.status === "error" && source.last_error && (
                  <p className="text-xs text-destructive mt-0.5 truncate">{source.last_error}</p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={() => handleRefresh(source.id)}
                  disabled={refreshingId === source.id}
                  className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-50"
                  title="Refresh now"
                >
                  <RefreshCw className={cn("w-4 h-4", refreshingId === source.id && "animate-spin")} />
                </button>
                <button
                  onClick={() => deleteSource.mutate([source.id])}
                  className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                  title="Delete source"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
            <span>{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, sources.length)} of {sources.length}</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2">{page} / {totalPages}</span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded hover:bg-muted disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        </>
        );
      })()}
    </div>
  );
}
