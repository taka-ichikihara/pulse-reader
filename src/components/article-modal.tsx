"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Bookmark, BookmarkCheck, Loader2, Share2, X } from "lucide-react";
import { formatRelativeDate, stripHtml, basePath, proxyImageUrl, decodeHtmlEntities, resolveArticleThumbnail } from "@/lib/utils";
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
  const [fetchedImageUrl, setFetchedImageUrl] = useState<string | null>(null);
  const [fetchingFull, setFetchingFull] = useState(false);
  const [heroError, setHeroError] = useState(false); // true = proxy falhou E URL direta também

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Reseta o erro da hero quando abre um artigo diferente
  useEffect(() => {
    setHeroError(false);
  }, [article?.id]);


  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    if (!open || !article) { setFullContent(null); setFetchedImageUrl(null); setHeroError(false); return; }

    // Sempre busca o post completo via Readability, mesmo que content_html exista no DB
    // content_html do RSS pode ser truncado — queremos o artigo inteiro
    setFetchingFull(true);
    setHeroError(false); // reset erro ao abrir novo artigo
    fetch(`${basePath}/api/article-content?url=${encodeURIComponent(article.url)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.content) setFullContent(data.content);
        if (data.lead_image_url) setFetchedImageUrl(data.lead_image_url);
      })
      .catch(() => null)
      .finally(() => setFetchingFull(false));
  }, [open, article]);

  if (!open || !article) return null;

  const timeAgo = formatRelativeDate(article.published_at ?? article.created_at);
  // fullContent (Readability) tem prioridade sobre content_html do RSS (pode ser truncado)
  const displayContent = fullContent ?? article.content_html;
  const hasContent = !!displayContent;
  const fallbackText = stripHtml(article.summary ?? "");
  // Prioridade: image_url do banco → lead_image_url da API → extraído do content
  // Decodifica entidades HTML na URL (ex: &#038; → &) para o proxy funcionar corretamente
  const rawHeroUrl = article.image_url
    ?? fetchedImageUrl
    ?? resolveArticleThumbnail(null, fullContent)
    ?? resolveArticleThumbnail(null, article.content_html);
  const heroImageUrl = rawHeroUrl ? decodeHtmlEntities(rawHeroUrl) : null;

  return (
    <div className="fixed inset-0 z-50 flex" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Reader panel */}
      <div
        className="relative z-10 ml-0 md:ml-64 w-full h-full flex flex-col bg-[#0a0a12] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Controls bar ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#ff2d78]/20 flex-shrink-0">
          <button
            onClick={onClose}
            className="p-2 rounded-full border border-[#302840] text-[#a098b0] hover:border-[#ff2d78] hover:text-[#ff2d78] transition-all"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            onClick={() => toggleSaved.mutate({ id: article.id, is_saved: !article.is_saved })}
            className={
              article.is_saved
                ? "flex items-center gap-2 px-4 py-2 rounded-lg border border-[#00ffcc]/50 text-[#00ffcc] font-label text-sm uppercase tracking-wider transition-all"
                : "flex items-center gap-2 px-4 py-2 rounded-lg border border-[#302840] text-[#a098b0] hover:border-[#00ffcc]/50 hover:text-[#00ffcc] font-label text-sm uppercase tracking-wider transition-all"
            }
          >
            {article.is_saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            <span>{article.is_saved ? "Salvo" : "Salvar"}</span>
          </button>
        </div>

        {/* ── Scrollable content ── */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-6 md:px-12 py-10">

            {/* Source + time */}
            <div className="flex items-center gap-3 text-xs font-label uppercase tracking-widest mb-4">
              {article.source_title && (
                <span className="text-[#00ffcc]" style={{ textShadow: "0 0 8px currentColor" }}>
                  {article.source_title}
                </span>
              )}
              {article.source_title && (
                <span className="w-1 h-1 bg-[#5a5068] rounded-full" />
              )}
              <span className="text-[#a098b0]">{timeAgo}</span>
            </div>

            {/* Hero image — ANTES do título, para visual correto */}
            {heroImageUrl && !heroError && (
              <div className="relative w-full aspect-[21/9] rounded-xl overflow-hidden mb-8"
                style={{ border: "1px solid rgba(255, 45, 120, 0.3)" }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a12] via-transparent to-transparent z-10 opacity-40" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={heroImageUrl}
                  src={proxyImageUrl(heroImageUrl) ?? heroImageUrl}
                  alt={article.title}
                  className="w-full h-full object-cover"
                  loading="eager"
                  onError={() => setHeroError(true)}
                />
                {article.author && (
                  <div className="absolute bottom-3 left-5 z-20 font-label text-[10px] text-white/40 uppercase tracking-widest">
                    Créditos: {article.author}
                  </div>
                )}
              </div>
            )}

            {/* Title */}
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-headline font-extrabold leading-tight text-[#e8e0f0] tracking-tighter mb-4">
              {decodeHtmlEntities(article.title)}
            </h1>

            {/* Article body */}
            {fetchingFull ? (
              <div className="flex items-center gap-3 text-[#a098b0] text-sm py-12">
                <Loader2 className="w-5 h-5 animate-spin text-[#ff2d78]" />
                Carregando transmissão completa…
              </div>
            ) : hasContent ? (
              <div
                className="prose-reader text-[#e8e0f0] text-lg leading-relaxed space-y-6"
                dangerouslySetInnerHTML={{ __html: displayContent! }}
              />
            ) : fallbackText ? (
              <p className="text-[#e8e0f0] text-lg leading-relaxed">
                {fallbackText}
              </p>
            ) : (
              <p className="text-[#5a5068] italic text-sm">
                Nenhum conteúdo disponível para esta transmissão.
              </p>
            )}

            {/* CTA + Tags */}
            <div className="pt-10 flex flex-col items-start gap-6">
              <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-8 py-4 rounded-lg font-headline font-bold uppercase tracking-widest text-sm flex items-center gap-3 text-[#1a0010] bg-[#ff2d78] shadow-[0_0_15px_rgba(255,45,120,0.4)] hover:shadow-[0_0_25px_rgba(255,45,120,0.6)] hover:-translate-y-0.5 transition-all duration-300"
              >
                Visite o Site
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>

            {/* Footer */}
            <footer className="mt-16 pt-8 border-t border-[#302840] flex flex-col md:flex-row justify-between items-center text-[#a098b0] text-sm gap-6">
              <button
                onClick={() => navigator.clipboard?.writeText(article.url)}
                className="flex items-center gap-3 hover:text-[#00ffcc] transition-colors"
              >
                <Share2 className="w-4 h-4 text-[#ff2d78]" style={{ filter: "drop-shadow(0 0 4px currentColor)" }} />
                <span>Compartilhe esta transmissão.</span>
              </button>
              <div className="flex gap-6">
                <a href={`${basePath}/privacy`} target="_blank" className="hover:text-[#00ffcc] transition-colors cursor-pointer">Privacidade</a>
                <a href={`${basePath}/terms`} target="_blank" className="hover:text-[#00ffcc] transition-colors cursor-pointer">Termos de Uso</a>
                <a href="https://wa.me/5511995955869?text=Ol%C3%A1%2C%20preciso%20de%20suporte%20com%20o%20Pulse%20Reader" target="_blank" rel="noopener noreferrer" className="hover:text-[#00ffcc] transition-colors cursor-pointer">Suporte</a>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
