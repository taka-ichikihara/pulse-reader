import { NextRequest, NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { refreshSource } from "@/lib/feed/refresher";
import type { Source } from "@/types";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const isInternal = request.headers.get("x-internal") === "1";

  if (!isInternal) {
    const user = await getServerUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const owned = await db`
      SELECT id FROM sources WHERE id = ${id}::uuid AND user_id = ${user.id}::uuid LIMIT 1
    `;
    if (!owned.length) return NextResponse.json({ error: "Source not found" }, { status: 404 });
  }

  const rows = await db`SELECT * FROM sources WHERE id = ${id}::uuid LIMIT 1`;
  if (!rows.length) return NextResponse.json({ error: "Source not found" }, { status: 404 });

  try {
    const result = await refreshSource(rows[0] as unknown as Source);
    return NextResponse.json({ data: result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[POST /api/sources/${id}/refresh]`, msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
