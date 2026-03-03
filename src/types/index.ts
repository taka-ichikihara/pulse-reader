// ============================================================
// PulseReader — Shared TypeScript Types
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json }
  | Json[];

// ── Database row types ────────────────────────────────────────

export interface Profile {
  id: string;
  name: string | null;
  created_at: string;
}

export interface Folder {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
  created_at: string;
}

export interface Source {
  id: string;
  user_id: string;
  title: string | null;
  feed_url: string;
  site_url: string | null;
  status: "ok" | "error" | "pending";
  last_fetched_at: string | null;
  fetch_interval_minutes: number;
  last_error: string | null;
  created_at: string;
}

export interface FolderSource {
  folder_id: string;
  source_id: string;
}

export interface Article {
  id: string;
  source_id: string;
  guid: string | null;
  title: string;
  url: string;
  author: string | null;
  published_at: string | null;
  summary: string | null;
  content_html: string | null;
  image_url: string | null;
  created_at: string;
}

export interface UserArticleState {
  user_id: string;
  article_id: string;
  is_read: boolean;
  is_saved: boolean;
  read_at: string | null;
  saved_at: string | null;
}

// ── Enriched / joined types ───────────────────────────────────

export interface ArticleWithState extends Article {
  is_read: boolean;
  is_saved: boolean;
  source_title: string | null;
  source_feed_url: string;
}

export interface SourceWithFolders extends Source {
  folders: { id: string; name: string }[];
}

export interface FolderWithSources extends Folder {
  sources: Source[];
}

// ── API request/response types ───────────────────────────────

export interface AddSourceRequest {
  feed_url: string;
  folder_id?: string;
}

export interface AddSourceResponse {
  source: Source;
}

export interface ArticlesQuery {
  page?: number;
  limit?: number;
  cursor?: string; // published_at ISO for cursor pagination
  folder_id?: string;
  source_id?: string;
  unread_only?: boolean;
  saved_only?: boolean;
  search?: string;
  days?: number; // last N days (default 7 for today)
}

export interface ArticlesResponse {
  articles: ArticleWithState[];
  next_cursor: string | null;
  total: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  has_more: boolean;
}

// ── Feed parser types ─────────────────────────────────────────

export interface ParsedFeedItem {
  guid: string;
  title: string;
  url: string;
  author: string | null;
  published_at: Date | null;
  summary: string | null;
  content_html: string | null;
  image_url: string | null;
}

export interface ParsedFeed {
  title: string | null;
  site_url: string | null;
  items: ParsedFeedItem[];
}

// ── OPML types ───────────────────────────────────────────────

export interface OpmlOutline {
  title: string;
  xmlUrl: string;
  htmlUrl?: string;
  folder?: string;
}

// ── Utility types ─────────────────────────────────────────────

export type ApiError = {
  error: string;
  details?: string;
};

export type ApiSuccess<T> = {
  data: T;
};
