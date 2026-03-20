import { NextRequest, NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { z } from "zod";

const CreateFolderSchema = z.object({
  name: z.string().min(1).max(100),
});

export async function GET() {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db`
    SELECT f.id, f.name, f.color, f.created_at,
      COALESCE(json_agg(
        json_build_object('id', s.id, 'title', s.title, 'feed_url', s.feed_url,
          'status', s.status, 'last_fetched_at', s.last_fetched_at)
      ) FILTER (WHERE s.id IS NOT NULL), '[]') AS sources
    FROM folders f
    LEFT JOIN folder_sources fs ON fs.folder_id = f.id
    LEFT JOIN sources s ON s.id = fs.source_id
    WHERE f.user_id = ${user.id}::uuid
    GROUP BY f.id ORDER BY f.name ASC
  `;

  return NextResponse.json({ data: rows });
}

export async function POST(request: NextRequest) {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = CreateFolderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation error", details: parsed.error.flatten() }, { status: 422 });
  }

  const rows = await db`
    INSERT INTO folders (user_id, name) VALUES (${user.id}::uuid, ${parsed.data.name}) RETURNING *
  `;
  return NextResponse.json({ data: rows[0] }, { status: 201 });
}
