import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const CreateFolderSchema = z.object({
  name: z.string().min(1).max(100),
});

/** GET /api/folders — list user folders with their sources */
export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("folders")
    .select(`
      *,
      folder_sources(
        source_id,
        sources(id, title, feed_url, status, last_fetched_at)
      )
    `)
    .eq("user_id", user.id)
    .order("name", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const folders = (data ?? []).map((f) => ({
    ...f,
    sources: (f.folder_sources ?? []).map((fs: { sources: unknown }) => fs.sources),
    folder_sources: undefined,
  }));

  return NextResponse.json({ data: folders });
}

/** POST /api/folders — create folder */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = CreateFolderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation error", details: parsed.error.flatten() }, { status: 422 });
  }

  const { data, error } = await supabase
    .from("folders")
    .insert({ user_id: user.id, name: parsed.data.name })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, { status: 201 });
}
