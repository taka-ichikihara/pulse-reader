import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const DEFAULT_DAYS = 7;

/**
 * GET /api/articles
 *
 * Query params:
 *   limit        number (default 20, max 100)
 *   cursor       ISO date string for cursor pagination (published_at of last item)
 *   folder_id    uuid — filter by folder
 *   source_id    uuid — filter by source
 *   unread_only  boolean string ("true")
 *   saved_only   boolean string ("true")
 *   search       string — ILIKE on title+summary
 *   days         number — last N days (default 7 for "Today" view; 0 = no filter)
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const limit = Math.min(parseInt(sp.get("limit") ?? String(DEFAULT_LIMIT)), MAX_LIMIT);
  const cursor = sp.get("cursor");
  const folder_id = sp.get("folder_id");
  const source_id = sp.get("source_id");
  const unread_only = sp.get("unread_only") === "true";
  const saved_only = sp.get("saved_only") === "true";
  const search = sp.get("search")?.trim() ?? "";
  const days = parseInt(sp.get("days") ?? String(DEFAULT_DAYS));

  // Build the query via a subquery approach:
  // 1. Get source_ids belonging to user (optionally filtered by folder)
  // 2. Query articles from those sources with filters

  let sourceIds: string[];

  if (source_id) {
    // Verify ownership
    const { data } = await supabase
      .from("sources")
      .select("id")
      .eq("id", source_id)
      .eq("user_id", user.id)
      .maybeSingle();
    sourceIds = data ? [data.id] : [];
  } else if (folder_id) {
    const { data } = await supabase
      .from("folder_sources")
      .select("source_id, folders!inner(user_id)")
      .eq("folders.user_id", user.id)
      .eq("folder_id", folder_id);
    sourceIds = (data ?? []).map((r: { source_id: string }) => r.source_id);
  } else {
    // All user sources
    const { data } = await supabase
      .from("sources")
      .select("id")
      .eq("user_id", user.id);
    sourceIds = (data ?? []).map((r: { id: string }) => r.id);
  }

  if (!sourceIds.length) {
    return NextResponse.json({
      data: { articles: [], next_cursor: null, total: 0 },
    });
  }

  const SELECT_FIELDS = `
    id, source_id, guid, title, url, author, published_at, summary, content_html, image_url, created_at,
    sources!inner(title, feed_url, user_id),
    user_article_state!left(is_read, is_saved, read_at, saved_at)
  `;

  // Build articles query
  let query = supabase
    .from("articles")
    .select(SELECT_FIELDS, { count: "exact" })
    .in("source_id", sourceIds)
    .eq("sources.user_id", user.id);

  // Date range filter
  if (days > 0) {
    const since = new Date(Date.now() - days * 86_400_000).toISOString();
    query = query.gte("published_at", since);
  }

  // Cursor pagination (published_at DESC)
  if (cursor) {
    query = query.lt("published_at", cursor);
  }

  // Search
  if (search) {
    query = query.or(
      `title.ilike.%${search}%,summary.ilike.%${search}%`
    );
  }

  // Fetch more rows when post-filtering is needed so pagination stays accurate
  const fetchLimit = (saved_only || unread_only) ? MAX_LIMIT : limit + 1;

  query = query
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(fetchLimit);

  const { data: initialRows, error, count: initialCount } = await query;
  let rows = initialRows;
  let count = initialCount;

  // Fallback: se o filtro de dias não retornou resultados, mostra os 10 últimos posts
  if (!error && days > 0 && !cursor && !search && !saved_only && (rows?.length ?? 0) === 0) {
    const fallback = await supabase
      .from("articles")
      .select(SELECT_FIELDS, { count: "exact" })
      .in("source_id", sourceIds)
      .eq("sources.user_id", user.id)
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(10);

    if (!fallback.error) {
      rows = fallback.data;
      count = fallback.count;
    }
  }

  if (error) {
    console.error("[GET /api/articles]", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const articles = (rows ?? []).slice(0, (saved_only || unread_only) ? undefined : limit);

  // Normalize user_article_state (LEFT join returns array or null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const normalized = articles.map((a: any) => {
    const uas = a.user_article_state;
    const state = Array.isArray(uas) ? uas[0] : uas;
    const src = Array.isArray(a.sources) ? a.sources[0] : a.sources;

    return {
      id: a.id as string,
      source_id: a.source_id as string,
      guid: a.guid as string | null,
      title: a.title as string,
      url: a.url as string,
      author: a.author as string | null,
      published_at: a.published_at as string | null,
      summary: a.summary as string | null,
      content_html: a.content_html as string | null,
      image_url: a.image_url as string | null,
      created_at: a.created_at as string,
      source_title: (src?.title as string | null) ?? null,
      source_feed_url: (src?.feed_url as string) ?? "",
      is_read: (state?.is_read as boolean) ?? false,
      is_saved: (state?.is_saved as boolean) ?? false,
    };
  });

  // Apply read/saved filters post-normalization
  const filtered = normalized
    .filter((a) => !unread_only || !a.is_read)
    .filter((a) => !saved_only || a.is_saved);

  const hasMore = (saved_only || unread_only)
    ? filtered.length > limit
    : (rows?.length ?? 0) > limit;

  const finalArticles = filtered.slice(0, limit);

  const next_cursor =
    hasMore && finalArticles.length > 0
      ? finalArticles[finalArticles.length - 1].published_at
      : null;

  return NextResponse.json({
    data: {
      articles: finalArticles,
      next_cursor,
      total: count ?? 0,
    },
  });
}
