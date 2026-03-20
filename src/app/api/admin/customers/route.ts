import { NextRequest, NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";

const VALID_SORT = ["created_at", "subscription_status", "plan", "trial_ends_at"] as const;
type SortCol = typeof VALID_SORT[number];

export async function GET(request: NextRequest) {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const adminCheck = await db`SELECT is_admin FROM profiles WHERE id = ${user.id}::uuid LIMIT 1`;
  if (!adminCheck[0]?.is_admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const page    = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
  const pageSize = 25;
  const filter  = searchParams.get("filter") ?? "all";
  const search  = searchParams.get("search") ?? "";
  const sortBy  = (VALID_SORT.includes(searchParams.get("sortBy") as SortCol)
    ? searchParams.get("sortBy") : "created_at") as SortCol;
  const sortDir = searchParams.get("sortDir") === "asc" ? "ASC" : "DESC";
  const offset  = (page - 1) * pageSize;

  const rows = await db`
    SELECT id, name, email, subscription_status, plan,
           trial_ends_at, subscription_ends_at, created_at,
           COUNT(*) OVER() AS total_count
    FROM profiles
    WHERE is_admin = false
      ${filter !== "all" ? db`AND subscription_status = ${filter}` : db``}
      ${search ? db`AND (name ILIKE ${"%" + search + "%"} OR email ILIKE ${"%" + search + "%"})` : db``}
    ORDER BY ${db(sortBy)} ${db.unsafe(sortDir)}
    LIMIT ${pageSize} OFFSET ${offset}
  `;

  const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const customers = rows.map(({ total_count: _tc, ...r }) => r);
  return NextResponse.json({ customers, total, page, pageSize });
}
