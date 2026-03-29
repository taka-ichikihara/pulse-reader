import { type ClassValue, clsx } from "clsx";

/**
 * Decodifica entidades HTML (ex: &#8217; → ', &amp; → &)
 * Funciona tanto no browser (via textarea) quanto no servidor (regex básico)
 */
export function decodeHtmlEntities(str: string | null | undefined): string {
  if (!str) return "";
  // No browser usamos o truque do textarea
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    try {
      const txt = document.createElement("textarea");
      txt.innerHTML = str;
      return txt.value;
    } catch {
      // fallback abaixo
    }
  }
  // Fallback SSR — cobre os casos mais comuns em feeds RSS
  return str
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;/gi, "'")
    .replace(/&apos;/gi, "'");
}
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Truncate a string to maxLen, appending "…" if needed */
export function truncate(str: string | null | undefined, maxLen: number): string {
  if (!str) return "";
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 1) + "…";
}

/** Format a date relative to now (e.g., "3 hours ago", "Jan 12") */
export function formatRelativeDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Strip HTML tags from a string */
export function stripHtml(html: string | null | undefined): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

/** Build a query string from an object, omitting undefined/null/empty values */
export function buildQueryString(params: Record<string, string | number | boolean | undefined | null>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      qs.set(key, String(value));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

/** Sleep for ms milliseconds */
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Base path prefix for client-side API fetch calls (empty in dev, /pulse-reader in prod) */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Wraps an external image URL through the local proxy route.
 * Solves mixed-content (HTTP on HTTPS page) and hotlink-protection issues.
 * Decodes HTML entities in the URL (e.g. &#038; → &) before encoding.
 * Returns null/undefined as-is so callers can fall back to the placeholder.
 */
export function proxyImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  // Decodifica entidades HTML na URL (ex: &#038; → &, &amp; → &)
  const cleanUrl = decodeHtmlEntities(url);
  return `${basePath}/api/image-proxy?url=${encodeURIComponent(cleanUrl)}`;
}

/**
 * Extrai a URL da primeira <img> encontrada em um HTML de conteúdo.
 * Usado como fallback de thumbnail quando image_url é null.
 * Prefere data-lazy-src / data-src (WordPress, Ghost, Substack) antes de src.
 */
export function extractFirstImageFromHtml(html: string | null | undefined): string | null {
  if (!html) return null;
  // Tenta lazy-src primeiro (mais comum em feeds modernos)
  const lazy = html.match(/<img[^>]+data-lazy-src=["']([^"']+)["']/i)
    ?? html.match(/<img[^>]+data-src=["']([^"']+)["']/i);
  if (lazy?.[1] && !lazy[1].startsWith('data:')) return lazy[1];
  // src padrão
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (m?.[1] && !m[1].startsWith('data:')) return m[1];
  return null;
}

/**
 * Resolve a melhor URL de thumbnail disponível para um artigo:
 * 1. image_url do banco
 * 2. Primeira imagem extraída do content_html
 */
export function resolveArticleThumbnail(
  imageUrl: string | null | undefined,
  contentHtml: string | null | undefined
): string | null {
  return imageUrl ?? extractFirstImageFromHtml(contentHtml);
}
