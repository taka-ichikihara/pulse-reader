import { NextRequest, NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { parseFeed, discoverFeedUrl } from "@/lib/feed/parser";
import { z } from "zod";

const AddSourceSchema = z.object({
  feed_url: z.string().url("Invalid feed URL"),
  folder_id: z.string().uuid().optional(),
});

export async function GET() {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db`
    SELECT s.*,
      COALESCE(json_agg(json_build_object('id', f.id, 'name', f.name))
        FILTER (WHERE f.id IS NOT NULL), '[]') AS folders
    FROM sources s
    LEFT JOIN folder_sources fs ON fs.source_id = s.id
    LEFT JOIN folders f ON f.id = fs.folder_id
    WHERE s.user_id = ${user.id}
    GROUP BY s.id ORDER BY s.created_at ASC
  `;

  return NextResponse.json({ data: rows });
}

export async function POST(request: NextRequest) {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = AddSourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation error", details: parsed.error.flatten() }, { status: 422 });
  }

  let { feed_url } = parsed.data;
  const { folder_id } = parsed.data;

  try {
    const probeRes = await fetch(feed_url, {
      method: "HEAD", headers: { "User-Agent": "PulseReader/1.0 RSS Bot" },
      signal: AbortSignal.timeout(8_000),
    });
    const ct = probeRes.headers.get("content-type") ?? "";
    if (!ct.includes("xml") && !ct.includes("rss") && !ct.includes("atom")) {
      const discovered = await discoverFeedUrl(feed_url);
      if (discovered) feed_url = discovered;
    }
  } catch { /* try direct */ }

  const existing = await db`
    SELECT id FROM sources WHERE user_id = ${user.id} AND feed_url = ${feed_url} LIMIT 1
  `;
  if (existing.length) {
    return NextResponse.json({ error: "Feed already added", source_id: existing[0].id }, { status: 409 });
  }

  let feedTitle: string | null = null;
  let siteUrl: string | null = null;
  try {
    const feed = await parseFeed(feed_url);
    feedTitle = feed.title;
    siteUrl = feed.site_url;
  } catch { /* retry on next refresh */ }

  const inserted = await db`
    INSERT INTO sources (user_id, feed_url, title, site_url, status)
    VALUES (${user.id}, ${feed_url}, ${feedTitle}, ${siteUrl}, 'pending')
    RETURNING *
  `;
  const source = inserted[0];

  if (folder_id) {
    await db`
      INSERT INTO folder_sources (folder_id, source_id)
      VALUES (${folder_id}::uuid, ${source.id as string}::uuid) ON CONFLICT DO NOTHING
    `.catch(() => {});
  }

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  fetch(`http://localhost:3000${basePath}/api/sources/${source.id}/refresh`, {
    method: "POST", headers: { "x-internal": "1" },
  }).catch(() => {});

  return NextResponse.json({ data: source }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { ids } = await request.json() as { ids: string[] };
  if (!Array.isArray(ids) || !ids.length) {
    return NextResponse.json({ error: "ids must be a non-empty array" }, { status: 400 });
  }

  await db`DELETE FROM sources WHERE id = ANY(${ids}::uuid[]) AND user_id = ${user.id}`;
  return NextResponse.json({ data: { deleted: ids.length } });
}
