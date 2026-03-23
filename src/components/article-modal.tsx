"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Bookmark, BookmarkCheck, Loader2, X } from "lucide-react";
import { cn, formatRelativeDate, stripHtml, basePath } from "@/lib/utils";
import type { ArticleWithState } from "@/types";
import { useToggleSaved } from "@/hooks/use-articles";

interface ArticleModalProps {
  article: ArticleWithState | null;
  open: boolean;
  onClose: () => void;
}

export function ArticleModal({ article, open, onClose }: ArticleModalProps) {
  const toggleSaved = useToggleSaved();
  const [fullContent, setFullContent] = useState<string | null>(null);
  const [fetchingFull, setFetchingFull] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  // Busca conteúdo completo quando o feed não tem
  useEffect(() => {
    if (!open || !article) { setFullContent(null); return; }
    if (article.content_html) { setFullContent(null); return; }

    setFetchingFull(true);
    fetch(`${basePath}/api/article-content?url=${encodeURIComponent(article.url)}`)
      .then((r) => r.json())
      .then((data) => { if (data.content) setFullContent(data.content); })
      .catch(() => null)
      .finally(() => setFetchingFull(false));
  }, [open, article]);

  if (!open || !article) return null;

  const timeAgo = formatRelativeDate(article.published_at ?? article.created_at);
  const displayContent = article.content_html ?? fullContent;
  const hasContent = !!displayContent;
  const fallbackText = stripHtml(article.summary ?? "");

  return (
    <div
      className="fixed inset-0 z-50 flex"
      onClick={onClose}
    >
      {/* Backdrop — cobre apenas a sidebar */}
      <div className="absolute inset-0 bg-black/40" />

      {/* Reader panel — da sidebar até a direita */}
      <div
        className="relative z-10 ml-0 md:ml-64 w-full h-full flex flex-col bg-[#1c1c1e] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header fixo ── */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/5 flex-shrink-0">
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={() => toggleSaved.mutate({ id: article.id, is_saved: !article.is_saved })}
              title={article.is_saved ? "Remover dos salvos" : "Salvar"}
              className={cn(
                "p-1.5 rounded-md transition-colors",
                article.is_saved
                  ? "text-blue-400 hover:bg-white/10"
                  : "text-zinc-400 hover:text-white hover:bg-white/10"
              )}
            >
              {article.is_saved
                ? <BookmarkCheck className="w-5 h-5" />
                : <Bookmark className="w-5 h-5" />
              }
            </button>

            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              title="Abrir no site original"
              className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ArrowUpRight className="w-5 h-5" />
            </a>
          </div>
        </div>

        {/* ── Conteúdo scrollável ── */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[640px] mx-auto px-6 py-8">

            {/* Título */}
            <h1 className="text-2xl font-bold leading-snug text-zinc-50 mb-3">
              {article.title}
            </h1>

            {/* Meta: fonte + autor + data */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm mb-6">
              {article.source_title && (
                <span className="text-emerald-400 font-medium">{article.source_title}</span>
              )}
              {(article.source_title && (article.author || timeAgo)) && (
                <span className="text-zinc-600">•</span>
              )}
              {article.author && (
                <span className="text-zinc-400">by {article.author}</span>
              )}
              {article.author && timeAgo && (
                <span className="text-zinc-600">/</span>
              )}
              <span className="text-zinc-500">{timeAgo}</span>
            </div>

            {/* Hero image — só exibe quando não tem content_html (evita duplicata) */}
            {article.image_url && !hasContent && (
              <div className="mb-6 rounded-lg overflow-hidden border border-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={article.image_url}
                  alt={article.title}
                  className="w-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                />
              </div>
            )}

            {/* Conteúdo do artigo */}
            {fetchingFull ? (
              <div className="flex items-center gap-2 text-zinc-500 text-sm py-8">
                <Loader2 className="w-4 h-4 animate-spin" />
                Carregando artigo completo…
              </div>
            ) : hasContent ? (
              <div
                className="article-content prose-reader"
                dangerouslySetInnerHTML={{ __html: displayContent! }}
              />
            ) : fallbackText ? (
              <p className="text-zinc-300 text-base leading-relaxed">
                {fallbackText}
              </p>
            ) : (
              <p className="text-zinc-500 italic text-sm">
                Nenhum conteúdo disponível.
              </p>
            )}

            {/* CTA ao final */}
            <div className="mt-10 pt-6 border-t border-white/5">
              <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
              >
                Ler artigo completo
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
