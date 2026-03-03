import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateOpml } from "@/lib/feed/opml";

/** GET /api/opml/export — download OPML of user's sources */
export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: sources, error } = await supabase
    .from("sources")
    .select(`
      id, title, feed_url, site_url,
      folder_sources(
        folders(id, name)
      )
    `)
    .eq("user_id", user.id)
    .order("title", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const normalized = (sources ?? []).map((s) => ({
    title: s.title,
    feed_url: s.feed_url,
    site_url: s.site_url,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    folders: (s.folder_sources ?? []).map((fs: any) => fs.folders as { id: string; name: string }),
  }));

  const opmlXml = generateOpml(normalized);

  return new NextResponse(opmlXml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="pulsereader-subscriptions.opml"`,
    },
  });
}
