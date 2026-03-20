import { NextRequest, NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { z } from "zod";

const UpdateFolderSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  color: z.string().nullable().optional(),
  source_ids: z.array(z.string().uuid()).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await db`SELECT id FROM folders WHERE id = ${id}::uuid AND user_id = ${user.id}::uuid LIMIT 1`;
  if (!owned.length) return NextResponse.json({ error: "Folder not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const parsed = UpdateFolderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation error", details: parsed.error.flatten() }, { status: 422 });
  }

  const { name, color, source_ids } = parsed.data;

  if (name !== undefined) await db`UPDATE folders SET name = ${name} WHERE id = ${id}::uuid`;
  if (color !== undefined) await db`UPDATE folders SET color = ${color} WHERE id = ${id}::uuid`;

  if (source_ids !== undefined) {
    await db`DELETE FROM folder_sources WHERE folder_id = ${id}::uuid`;
    if (source_ids.length > 0) {
      const valid = await db`
        SELECT id FROM sources WHERE id = ANY(${source_ids}::uuid[]) AND user_id = ${user.id}::uuid
      `;
      if (valid.length > 0) {
        await db`INSERT INTO folder_sources ${db(valid.map((s) => ({ folder_id: id, source_id: s.id as string })))}`;
      }
    }
  }

  return NextResponse.json({ data: { id, updated: true } });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await db`DELETE FROM folders WHERE id = ${id}::uuid AND user_id = ${user.id}::uuid`;
  return NextResponse.json({ data: { deleted: true } });
}
