import { NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";

const MONTHLY_PRICE = 29;
const ANNUAL_PRICE_PER_MONTH = 249 / 12;

export async function GET() {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const adminCheck = await db`SELECT is_admin FROM profiles WHERE id = ${user.id}::uuid LIMIT 1`;
  if (!adminCheck[0]?.is_admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const profiles = await db`SELECT subscription_status, plan FROM profiles WHERE is_admin = false`;

  const active   = profiles.filter((p) => p.subscription_status === "active");
  const trialing = profiles.filter((p) => p.subscription_status === "trialing");
  const pastDue  = profiles.filter((p) => p.subscription_status === "past_due");
  const canceled = profiles.filter((p) => p.subscription_status === "canceled");

  const mrr = active.reduce((sum, p) =>
    sum + (p.plan === "annual" ? ANNUAL_PRICE_PER_MONTH : MONTHLY_PRICE), 0);

  return NextResponse.json({
    mrr: Math.round(mrr * 100) / 100,
    active: active.length, trialing: trialing.length,
    pastDue: pastDue.length, canceled: canceled.length,
    total: profiles.length,
  });
}
