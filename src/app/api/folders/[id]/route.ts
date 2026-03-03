import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const UpdateFolderSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  color: z.string().nullable().optional(),
  source_ids: z.array(z.string().uuid()).optional(),
});

/** PATCH /api/folders/:id — update name and/or sources */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Verify ownership
  const { data: folder } = await supabase
    .from("folders")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!folder) return NextResponse.json({ error: "Folder not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const parsed = UpdateFolderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation error", details: parsed.error.flatten() }, { status: 422 });
  }

  const { name, color, source_ids } = parsed.data;

  if (name !== undefined || color !== undefined) {
    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (color !== undefined) updates.color = color;
    const { error } = await supabase.from("folders").update(updates).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (source_ids !== undefined) {
    // Replace folder_sources: delete all then insert new
    await supabase.from("folder_sources").delete().eq("folder_id", id);

    if (source_ids.length > 0) {
      // Only include sources owned by user
      const { data: ownedSources } = await supabase
        .from("sources")
        .select("id")
        .in("id", source_ids)
        .eq("user_id", user.id);

      const validIds = (ownedSources ?? []).map((s: { id: string }) => s.id);

      if (validIds.length > 0) {
        await supabase.from("folder_sources").insert(
          validIds.map((sid: string) => ({ folder_id: id, source_id: sid }))
        );
      }
    }
  }

  return NextResponse.json({ data: { id, updated: true } });
}

/** DELETE /api/folders/:id */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { error } = await supabase
    .from("folders")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: { deleted: true } });
}
