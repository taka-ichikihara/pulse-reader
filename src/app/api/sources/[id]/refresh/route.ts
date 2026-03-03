import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClientDirect } from "@/lib/supabase/server";
import { refreshSource } from "@/lib/feed/refresher";

/** POST /api/sources/:id/refresh — manual "Refresh now" */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Internal calls (from POST /api/sources) skip user auth
  const isInternal = request.headers.get("x-internal") === "1";

  const supabase = await createClient();

  if (!isInternal) {
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify ownership
    const { data: source } = await supabase
      .from("sources")
      .select("id, user_id")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!source) {
      return NextResponse.json({ error: "Source not found" }, { status: 404 });
    }
  }

  // Fetch the full source row
  const serviceClient = createServiceClientDirect();
  const { data: source, error: fetchErr } = await serviceClient
    .from("sources")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchErr || !source) {
    return NextResponse.json({ error: "Source not found" }, { status: 404 });
  }

  try {
    const result = await refreshSource(serviceClient, source);
    return NextResponse.json({ data: result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[POST /api/sources/${id}/refresh]`, msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
