import { NextRequest, NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { parseOpml } from "@/lib/feed/opml";
import { parseFeed } from "@/lib/feed/parser";

export async function POST(request: NextRequest) {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let xml = "";
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "Missing 'file' field" }, { status: 400 });
    xml = await file.text();
  } else if (contentType.includes("application/json")) {
    xml = ((await request.json()) as { xml?: string }).xml ?? "";
  } else {
    xml = await request.text();
  }

  if (!xml.trim()) return NextResponse.json({ error: "Empty OPML content" }, { status: 400 });

  let outlines;
  try {
    outlines = parseOpml(xml);
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to parse OPML", details: err instanceof Error ? err.message : String(err) },
      { status: 422 }
    );
  }

  if (!outlines.length) return NextResponse.json({ error: "No feed entries found in OPML" }, { status: 422 });

  const results: { feed_url: string; status: "imported" | "duplicate" | "error"; source_id?: string; error?: string }[] = [];
  const folderCache: Record<string, string> = {};

  for (const outline of outlines) {
    if (outline.folder && !folderCache[outline.folder]) {
      const existing = await db`
        SELECT id FROM folders WHERE user_id = ${user.id}::uuid AND name = ${outline.folder} LIMIT 1
      `;
      if (existing.length) {
        folderCache[outline.folder] = existing[0].id as string;
      } else {
        const created = await db`
          INSERT INTO folders (user_id, name) VALUES (${user.id}::uuid, ${outline.folder}) RETURNING id
        `;
        if (created.length) folderCache[outline.folder] = created[0].id as string;
      }
    }
  }

  for (const outline of outlines) {
    const { xmlUrl: feed_url, title, htmlUrl, folder } = outline;

    const dup = await db`
      SELECT id FROM sources WHERE user_id = ${user.id}::uuid AND feed_url = ${feed_url} LIMIT 1
    `;
    if (dup.length) { results.push({ feed_url, status: "duplicate", source_id: dup[0].id as string }); continue; }

    let feedTitle = title;
    let siteUrl = htmlUrl ?? null;
    try {
      const feed = await parseFeed(feed_url);
      feedTitle = feed.title ?? title;
      siteUrl = feed.site_url ?? siteUrl;
    } catch { /* use OPML metadata */ }

    try {
      const ins = await db`
        INSERT INTO sources (user_id, feed_url, title, site_url, status)
        VALUES (${user.id}::uuid, ${feed_url}, ${feedTitle}, ${siteUrl}, 'pending')
        RETURNING id
      `;
      const sourceId = ins[0].id as string;

      if (folder && folderCache[folder]) {
        await db`
          INSERT INTO folder_sources (folder_id, source_id)
          VALUES (${folderCache[folder]}::uuid, ${sourceId}::uuid) ON CONFLICT DO NOTHING
        `.catch(() => {});
      }

      results.push({ feed_url, status: "imported", source_id: sourceId });
    } catch (err) {
      results.push({ feed_url, status: "error", error: err instanceof Error ? err.message : String(err) });
    }
  }

  return NextResponse.json({
    data: {
      total: outlines.length,
      imported: results.filter((r) => r.status === "imported").length,
      duplicates: results.filter((r) => r.status === "duplicate").length,
      errors: results.filter((r) => r.status === "error").length,
      results,
    },
  });
}
