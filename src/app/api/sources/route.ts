import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseFeed, discoverFeedUrl } from "@/lib/feed/parser";
import { z } from "zod";

const AddSourceSchema = z.object({
  feed_url: z.string().url("Invalid feed URL"),
  folder_id: z.string().uuid().optional(),
});

/** GET /api/sources — list user's sources */
export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("sources")
    .select(`
      *,
      folder_sources(
        folder_id,
        folders(id, name)
      )
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("[GET /api/sources]", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Flatten folder join
  const sources = (data ?? []).map((s) => ({
    ...s,
    folders: (s.folder_sources ?? []).map((fs: { folders: { id: string; name: string } }) => fs.folders),
    folder_sources: undefined,
  }));

  return NextResponse.json({ data: sources });
}

/** POST /api/sources — add a new feed source */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = AddSourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation error", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  let { feed_url } = parsed.data;
  const { folder_id } = parsed.data;

  // Auto-descoberta: se a URL não for diretamente um feed, tenta encontrar o feed na página
  try {
    const probeRes = await fetch(feed_url, {
      method: "HEAD",
      headers: { "User-Agent": "PulseReader/1.0 RSS Bot" },
      signal: AbortSignal.timeout(8_000),
    });
    const ct = probeRes.headers.get("content-type") ?? "";
    const isXml = ct.includes("xml") || ct.includes("rss") || ct.includes("atom");
    if (!isXml) {
      const discovered = await discoverFeedUrl(feed_url);
      if (discovered) feed_url = discovered;
    }
  } catch {
    // Se o HEAD falhar, tentamos direto — parseFeed vai dar o erro correto
  }

  // Check if already exists for this user
  const { data: existing } = await supabase
    .from("sources")
    .select("id")
    .eq("user_id", user.id)
    .eq("feed_url", feed_url)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "Feed already added", source_id: existing.id },
      { status: 409 }
    );
  }

  // Try to parse feed to get title + site_url
  let feedTitle: string | null = null;
  let siteUrl: string | null = null;

  try {
    const feed = await parseFeed(feed_url);
    feedTitle = feed.title;
    siteUrl = feed.site_url;
  } catch (err) {
    console.warn("[POST /api/sources] Could not pre-fetch feed:", err instanceof Error ? err.message : err);
    // Continue — will retry on next refresh
  }

  const { data: source, error: insertErr } = await supabase
    .from("sources")
    .insert({
      user_id: user.id,
      feed_url,
      title: feedTitle,
      site_url: siteUrl,
      status: "pending",
    })
    .select()
    .single();

  if (insertErr) {
    console.error("[POST /api/sources]", insertErr.message);
    return NextResponse.json({ error: insertErr.message }, { status: 500 });
  }

  // Assign to folder if provided
  if (folder_id) {
    const { error: fsErr } = await supabase
      .from("folder_sources")
      .insert({ folder_id, source_id: source.id });

    if (fsErr) {
      console.warn("[POST /api/sources] folder_sources insert failed:", fsErr.message);
    }
  }

  // Trigger initial fetch in background (best-effort)
  fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/sources/${source.id}/refresh`, {
    method: "POST",
    headers: { "x-internal": "1" },
  }).catch(() => {});

  return NextResponse.json({ data: source }, { status: 201 });
}

/** DELETE /api/sources — delete sources by id list */
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { ids } = await request.json() as { ids: string[] };
  if (!Array.isArray(ids) || !ids.length) {
    return NextResponse.json({ error: "ids must be a non-empty array" }, { status: 400 });
  }

  const { error } = await supabase
    .from("sources")
    .delete()
    .in("id", ids)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: { deleted: ids.length } });
}
