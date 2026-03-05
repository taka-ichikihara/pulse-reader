import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MONTHLY_PRICE = 29;
const ANNUAL_PRICE_PER_MONTH = 249 / 12;

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();

  if (!profile?.is_admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data: profiles } = await supabase
    .from("profiles")
    .select("subscription_status, plan")
    .neq("is_admin", true);

  if (!profiles) return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });

  const active = profiles.filter((p) => p.subscription_status === "active");
  const trialing = profiles.filter((p) => p.subscription_status === "trialing");
  const pastDue = profiles.filter((p) => p.subscription_status === "past_due");
  const canceled = profiles.filter((p) => p.subscription_status === "canceled");

  const mrr = active.reduce((sum, p) => {
    if (p.plan === "annual") return sum + ANNUAL_PRICE_PER_MONTH;
    return sum + MONTHLY_PRICE;
  }, 0);

  return NextResponse.json({
    mrr: Math.round(mrr * 100) / 100,
    active: active.length,
    trialing: trialing.length,
    pastDue: pastDue.length,
    canceled: canceled.length,
    total: profiles.length,
  });
}
