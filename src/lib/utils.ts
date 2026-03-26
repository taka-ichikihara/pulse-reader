import { type ClassValue, clsx } from "clsx";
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
 * Returns null/undefined as-is so callers can fall back to the placeholder.
 */
export function proxyImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return `${basePath}/api/image-proxy?url=${encodeURIComponent(url)}`;
}
