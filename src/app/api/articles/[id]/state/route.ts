import { NextRequest, NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { z } from "zod";

const StateSchema = z.object({
  is_read: z.boolean().optional(),
  is_saved: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = StateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation error", details: parsed.error.flatten() }, { status: 422 });
  }

  const { is_read, is_saved } = parsed.data;
  const now = new Date().toISOString();

  const rows = await db`
    INSERT INTO user_article_state (user_id, article_id, is_read, is_saved, read_at, saved_at)
    VALUES (${user.id}::uuid, ${id}::uuid, ${is_read ?? false}, ${is_saved ?? false},
            ${is_read ? now : null}, ${is_saved ? now : null})
    ON CONFLICT (user_id, article_id) DO UPDATE SET
      is_read  = CASE WHEN ${is_read  !== undefined} THEN ${is_read  ?? false} ELSE user_article_state.is_read  END,
      read_at  = CASE WHEN ${is_read  !== undefined} THEN ${is_read  ? now : null} ELSE user_article_state.read_at  END,
      is_saved = CASE WHEN ${is_saved !== undefined} THEN ${is_saved ?? false} ELSE user_article_state.is_saved END,
      saved_at = CASE WHEN ${is_saved !== undefined} THEN ${is_saved ? now : null} ELSE user_article_state.saved_at END
    RETURNING *
  `;

  return NextResponse.json({ data: rows[0] });
}
