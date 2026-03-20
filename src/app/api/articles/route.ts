import { NextRequest, NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const DEFAULT_DAYS = 7;

export async function GET(request: NextRequest) {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = request.nextUrl.searchParams;
  const limit = Math.min(parseInt(sp.get("limit") ?? String(DEFAULT_LIMIT)), MAX_LIMIT);
  const cursor = sp.get("cursor");
  const folder_id = sp.get("folder_id");
  const source_id = sp.get("source_id");
  const unread_only = sp.get("unread_only") === "true";
  const saved_only = sp.get("saved_only") === "true";
  const search = sp.get("search")?.trim() ?? "";
  const days = parseInt(sp.get("days") ?? String(DEFAULT_DAYS));

  const userId = user.id;

  // Resolve source_ids
  let sourceIds: string[];

  if (source_id) {
    const rows = await db`
      SELECT id FROM sources WHERE id = ${source_id}::uuid AND user_id = ${userId}::uuid LIMIT 1
    `;
    sourceIds = rows.map((r) => r.id as string);
  } else if (folder_id) {
    const rows = await db`
      SELECT fs.source_id FROM folder_sources fs
      INNER JOIN folders f ON f.id = fs.folder_id
      WHERE f.user_id = ${userId}::uuid AND fs.folder_id = ${folder_id}::uuid
    `;
    sourceIds = rows.map((r) => r.source_id as string);
  } else {
    const rows = await db`SELECT id FROM sources WHERE user_id = ${userId}::uuid`;
    sourceIds = rows.map((r) => r.id as string);
  }

  if (!sourceIds.length) {
    return NextResponse.json({ data: { articles: [], next_cursor: null, total: 0 } });
  }

  const fetchLimit = (saved_only || unread_only) ? MAX_LIMIT : limit + 1;
  const since = days > 0 ? new Date(Date.now() - days * 86_400_000).toISOString() : null;

  const rows = await db`
    SELECT
      a.id, a.source_id, a.guid, a.title, a.url, a.author,
      a.published_at, a.summary, a.content_html, a.image_url, a.created_at,
      s.title AS source_title, s.feed_url AS source_feed_url,
      COALESCE(uas.is_read, false)  AS is_read,
      COALESCE(uas.is_saved, false) AS is_saved
    FROM articles a
    INNER JOIN sources s ON s.id = a.source_id AND s.user_id = ${userId}::uuid
    LEFT JOIN user_article_state uas
      ON uas.article_id = a.id AND uas.user_id = ${userId}::uuid
    WHERE a.source_id = ANY(${sourceIds}::uuid[])
      ${since ? db`AND a.published_at >= ${since}::timestamptz` : db``}
      ${cursor ? db`AND a.published_at < ${cursor}::timestamptz` : db``}
      ${search ? db`AND (a.title ILIKE ${"%" + search + "%"} OR a.summary ILIKE ${"%" + search + "%"})` : db``}
    ORDER BY a.published_at DESC NULLS LAST
    LIMIT ${fetchLimit}
  `;

  let finalRows = rows;

  // Fallback: sem resultados no período, mostrar últimos 10
  if (days > 0 && !cursor && !search && !saved_only && !unread_only && rows.length === 0) {
    finalRows = await db`
      SELECT
        a.id, a.source_id, a.guid, a.title, a.url, a.author,
        a.published_at, a.summary, a.content_html, a.image_url, a.created_at,
        s.title AS source_title, s.feed_url AS source_feed_url,
        COALESCE(uas.is_read, false)  AS is_read,
        COALESCE(uas.is_saved, false) AS is_saved
      FROM articles a
      INNER JOIN sources s ON s.id = a.source_id AND s.user_id = ${userId}::uuid
      LEFT JOIN user_article_state uas
        ON uas.article_id = a.id AND uas.user_id = ${userId}::uuid
      WHERE a.source_id = ANY(${sourceIds}::uuid[])
      ORDER BY a.published_at DESC NULLS LAST
      LIMIT 10
    `;
  }

  const filtered = finalRows
    .filter((a) => !unread_only || !a.is_read)
    .filter((a) => !saved_only || a.is_saved);

  const hasMore = (saved_only || unread_only)
    ? filtered.length > limit
    : rows.length > limit;

  const articles = filtered.slice(0, limit);
  const next_cursor = hasMore && articles.length > 0
    ? (articles[articles.length - 1].published_at as string)
    : null;

  return NextResponse.json({
    data: { articles, next_cursor, total: articles.length },
  });
}
