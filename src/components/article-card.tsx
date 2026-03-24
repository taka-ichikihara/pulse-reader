"use client";

import { useState } from "react";
import { Bookmark, BookmarkCheck, CheckCircle2, Circle, Clock } from "lucide-react";
import { cn, formatRelativeDate, stripHtml } from "@/lib/utils";
import type { ArticleWithState } from "@/types";
import { useMarkRead, useToggleSaved } from "@/hooks/use-articles";
import { ArticleModal } from "./article-modal";

interface ArticleCardProps {
  article: ArticleWithState;
}

const PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%231e1e30'/%3E%3C/svg%3E";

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

  const timeAgo = formatRelativeDate(article.published_at ?? article.created_at);
  const readTime = Math.max(1, Math.ceil((article.summary?.length ?? 0) / 500)) + " min";
  const source = article.author ?? "Unknown";

  return (
    <>
      <div
        onClick={handleOpen}
        className={cn(
          "group relative aspect-square rounded-xl overflow-hidden cursor-pointer",
          "bg-[#1e1e30] transition-all duration-300",
          article.is_read && "opacity-70"
        )}
        style={{
          border: "1px solid rgba(255, 45, 120, 0.3)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.border = "1px solid rgba(255, 45, 120, 0.6)";
          e.currentTarget.style.boxShadow = "0 0 16px rgba(255, 45, 120, 0.2)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.border = "1px solid rgba(255, 45, 120, 0.3)";
          e.currentTarget.style.boxShadow = "none";
        }}
      >
        {/* ── Full-bleed background image ── */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={article.image_url ?? PLACEHOLDER}
          alt={article.title}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            (e.target as HTMLImageElement).src = PLACEHOLDER;
          }}
        />

        {/* ── Gradient overlay ── */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a12] via-[#0a0a12]/60 to-transparent" />

        {/* ── Unread dot ── */}
        {!article.is_read && (
          <span
            className="absolute top-2 left-2 z-10 w-2.5 h-2.5 rounded-full bg-[#00ffcc]"
            style={{ boxShadow: "0 0 8px #00ffcc, 0 0 16px rgba(0, 255, 204, 0.4)" }}
          />
        )}

        {/* ── Action buttons (read/save) ── */}
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            onClick={handleToggleRead}
            title={article.is_read ? "Marcar não lido" : "Marcar lido"}
            className="p-1.5 rounded-md bg-[#0a0a12]/80 backdrop-blur-sm text-[#a098b0] hover:text-[#e8e0f0] transition-colors"
          >
            {article.is_read ? (
              <CheckCircle2 className="w-4 h-4 text-[#00ffcc]" />
            ) : (
              <Circle className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={handleSave}
            title={article.is_saved ? "Remover dos salvos" : "Salvar"}
            className={cn(
              "p-1.5 rounded-md backdrop-blur-sm transition-colors",
              article.is_saved
                ? "bg-[#ff2d78]/80 text-white"
                : "bg-[#0a0a12]/80 text-[#a098b0] hover:text-[#e8e0f0]"
            )}
          >
            {article.is_saved ? (
              <BookmarkCheck className="w-4 h-4" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* ── Content (bottom positioned) ── */}
        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col p-3">
          {/* Category/source + time */}
          <div className="flex items-center gap-1.5 mb-1.5">
            <span
              className="font-label text-[10px] uppercase tracking-widest text-[#00ffcc]"
              style={{ textShadow: "0 0 8px rgba(0, 255, 204, 0.6)" }}
            >
              {source}
            </span>
            <span className="text-[10px] text-[#a098b0]">&middot;</span>
            <span className="text-[10px] font-label text-[#a098b0]">{timeAgo}</span>
          </div>

          {/* Title */}
          <h3 className="font-headline font-bold text-lg text-[#e8e0f0] line-clamp-2 leading-snug transition-colors duration-200 group-hover:text-[#ff2d78]">
            {article.title}
          </h3>

          {/* Footer */}
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#302840]/30">
            <span className="text-[10px] font-bold text-[#e8e0f0]">
              {article.author ?? "Unknown"}
            </span>
            <span className="flex items-center gap-1 text-[9px] font-label text-[#a098b0]">
              <Clock className="w-3 h-3" />
              {readTime}
            </span>
          </div>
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
