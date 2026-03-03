import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseOpml } from "@/lib/feed/opml";
import { parseFeed } from "@/lib/feed/parser";

/**
 * POST /api/opml/import
 *
 * Accept multipart/form-data with field "file" (OPML file)
 * OR application/json with { xml: "..." }
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let xml = "";

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "Missing 'file' field" }, { status: 400 });
    xml = await file.text();
  } else if (contentType.includes("application/json")) {
    const body = await request.json() as { xml?: string };
    xml = body.xml ?? "";
  } else {
    // Try raw body
    xml = await request.text();
  }

  if (!xml.trim()) {
    return NextResponse.json({ error: "Empty OPML content" }, { status: 400 });
  }

  let outlines;
  try {
    outlines = parseOpml(xml);
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to parse OPML", details: err instanceof Error ? err.message : String(err) },
      { status: 422 }
    );
  }

  if (!outlines.length) {
    return NextResponse.json({ error: "No feed entries found in OPML" }, { status: 422 });
  }

  const results: {
    feed_url: string;
    status: "imported" | "duplicate" | "error";
    source_id?: string;
    error?: string;
  }[] = [];

  // Ensure folders exist
  const folderCache: Record<string, string> = {}; // name → id

  for (const outline of outlines) {
    if (outline.folder && !folderCache[outline.folder]) {
      // Check if folder exists
      const { data: existingFolder } = await supabase
        .from("folders")
        .select("id")
        .eq("user_id", user.id)
        .eq("name", outline.folder)
        .maybeSingle();

      if (existingFolder) {
        folderCache[outline.folder] = existingFolder.id;
      } else {
        const { data: newFolder } = await supabase
          .from("folders")
          .insert({ user_id: user.id, name: outline.folder })
          .select("id")
          .single();
        if (newFolder) folderCache[outline.folder] = newFolder.id;
      }
    }
  }

  // Import sources
  for (const outline of outlines) {
    const { xmlUrl: feed_url, title, htmlUrl, folder } = outline;

    // Check duplicate
    const { data: existing } = await supabase
      .from("sources")
      .select("id")
      .eq("user_id", user.id)
      .eq("feed_url", feed_url)
      .maybeSingle();

    if (existing) {
      results.push({ feed_url, status: "duplicate", source_id: existing.id });
      continue;
    }

    // Try to get feed metadata
    let feedTitle = title;
    let siteUrl = htmlUrl ?? null;
    try {
      const feed = await parseFeed(feed_url);
      feedTitle = feed.title ?? title;
      siteUrl = feed.site_url ?? siteUrl;
    } catch {
      // Use OPML metadata as fallback
    }

    const { data: source, error: insertErr } = await supabase
      .from("sources")
      .insert({ user_id: user.id, feed_url, title: feedTitle, site_url: siteUrl, status: "pending" })
      .select("id")
      .single();

    if (insertErr) {
      results.push({ feed_url, status: "error", error: insertErr.message });
      continue;
    }

    // Assign to folder
    if (folder && folderCache[folder] && source) {
      try {
        await supabase
          .from("folder_sources")
          .insert({ folder_id: folderCache[folder], source_id: source.id });
      } catch {
        // ignore folder assignment errors
      }
    }

    results.push({ feed_url, status: "imported", source_id: source?.id });
  }

  const imported = results.filter((r) => r.status === "imported").length;
  const duplicates = results.filter((r) => r.status === "duplicate").length;
  const errors = results.filter((r) => r.status === "error").length;

  return NextResponse.json({
    data: { total: outlines.length, imported, duplicates, errors, results },
  });
}
