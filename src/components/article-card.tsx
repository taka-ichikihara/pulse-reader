"use client";

import { useState } from "react";
import { Bookmark, BookmarkCheck, CheckCircle2, Circle } from "lucide-react";
import { cn, formatRelativeDate, truncate, stripHtml } from "@/lib/utils";
import type { ArticleWithState } from "@/types";
import { useMarkRead, useToggleSaved } from "@/hooks/use-articles";
import { ArticleModal } from "./article-modal";

interface ArticleCardProps {
  article: ArticleWithState;
}

const PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='340' viewBox='0 0 600 340'%3E%3Crect width='600' height='340' fill='%2327272a'/%3E%3C/svg%3E";

export function ArticleCard({ article }: ArticleCardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const markRead = useMarkRead();
  const toggleSaved = useToggleSaved();

  function handleOpen() {
    setModalOpen(true);
    if (!article.is_read) markRead.mutate({ id: article.id, is_read: true });
  }

  function handleSave(e: React.MouseEvent) {
    e.stopPropagation();
    toggleSaved.mutate({ id: article.id, is_saved: !article.is_saved });
  }

  function handleToggleRead(e: React.MouseEvent) {
    e.stopPropagation();
    markRead.mutate({ id: article.id, is_read: !article.is_read });
  }

  const summary = truncate(stripHtml(article.summary), 130);
  const timeAgo = formatRelativeDate(article.published_at ?? article.created_at);

  return (
    <>
      <div
        onClick={handleOpen}
        className={cn(
          "group relative flex flex-col rounded-lg overflow-hidden cursor-pointer",
          "bg-zinc-900 hover:bg-zinc-800 transition-colors duration-150",
          article.is_read && "opacity-70"
        )}
      >
        {/* ── Imagem ── */}
        <div className="relative w-full aspect-video overflow-hidden bg-zinc-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={article.image_url ?? PLACEHOLDER}
            alt={article.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
          />

          {/* Gradiente inferior */}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-zinc-900/80 to-transparent" />

          {/* Ações — aparecem no hover */}
          <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleToggleRead}
              title={article.is_read ? "Marcar não lido" : "Marcar lido"}
              className="p-1.5 rounded-md bg-zinc-900/80 backdrop-blur-sm text-zinc-300 hover:text-white hover:bg-zinc-700 transition-colors"
            >
              {article.is_read
                ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                : <Circle className="w-4 h-4" />
              }
            </button>
            <button
              onClick={handleSave}
              title={article.is_saved ? "Remover dos salvos" : "Salvar"}
              className={cn(
                "p-1.5 rounded-md backdrop-blur-sm transition-colors",
                article.is_saved
                  ? "bg-primary/80 text-white"
                  : "bg-zinc-900/80 text-zinc-300 hover:text-white hover:bg-zinc-700"
              )}
            >
              {article.is_saved
                ? <BookmarkCheck className="w-4 h-4" />
                : <Bookmark className="w-4 h-4" />
              }
            </button>
          </div>

          {/* Ponto não lido */}
          {!article.is_read && (
            <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-blue-500 shadow-lg" />
          )}
        </div>

        {/* ── Conteúdo ── */}
        <div className="flex flex-col gap-2 p-3">
          {/* Título */}
          <h3 className="text-sm font-semibold leading-snug text-zinc-100 line-clamp-3">
            {article.title}
          </h3>

          {/* Autor + tempo */}
          <p className="text-xs text-zinc-500">
            {article.author
              ? `by ${article.author} / ${timeAgo}`
              : timeAgo
            }
          </p>

          {/* Resumo */}
          {summary && (
            <p className="text-xs text-zinc-400 line-clamp-3 leading-relaxed">
              {summary}
            </p>
          )}
        </div>
      </div>

      <ArticleModal
        article={article}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
