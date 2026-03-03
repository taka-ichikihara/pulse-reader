import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const StateSchema = z.object({
  is_read: z.boolean().optional(),
  is_saved: z.boolean().optional(),
});

/** PATCH /api/articles/:id/state — update read/saved state */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = StateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation error", details: parsed.error.flatten() }, { status: 422 });
  }

  const update: Record<string, unknown> = { user_id: user.id, article_id: id };

  if (parsed.data.is_read !== undefined) {
    update.is_read = parsed.data.is_read;
    update.read_at = parsed.data.is_read ? new Date().toISOString() : null;
  }

  if (parsed.data.is_saved !== undefined) {
    update.is_saved = parsed.data.is_saved;
    update.saved_at = parsed.data.is_saved ? new Date().toISOString() : null;
  }

  const { data, error } = await supabase
    .from("user_article_state")
    .upsert(update, { onConflict: "user_id,article_id" })
    .select()
    .single();

  if (error) {
    console.error("[PATCH /api/articles/:id/state]", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
