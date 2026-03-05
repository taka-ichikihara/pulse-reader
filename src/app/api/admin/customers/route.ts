import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();

  if (!profile?.is_admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const pageSize = 25;
  const filter = searchParams.get("filter") ?? "all";
  const search = searchParams.get("search") ?? "";
  const sortBy = searchParams.get("sortBy") ?? "created_at";
  const sortDir = searchParams.get("sortDir") ?? "desc";

  let query = supabase
    .from("profiles")
    .select(`
      id,
      name,
      email,
      subscription_status,
      plan,
      trial_ends_at,
      subscription_ends_at,
      created_at
    `, { count: "exact" })
    .neq("is_admin", true);

  if (filter !== "all") {
    query = query.eq("subscription_status", filter);
  }

  if (search) {
    query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
  }

  const validSortColumns = ["created_at", "subscription_status", "plan", "trial_ends_at"];
  const col = validSortColumns.includes(sortBy) ? sortBy : "created_at";
  query = query.order(col, { ascending: sortDir === "asc" });

  const from = (page - 1) * pageSize;
  query = query.range(from, from + pageSize - 1);

  const { data: customers, count, error } = await query;

  if (error) return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });

  return NextResponse.json({
    customers: customers ?? [],
    total: count ?? 0,
    page,
    pageSize,
  });
}
