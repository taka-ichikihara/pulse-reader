import { NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe/client";

export async function POST() {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db`SELECT stripe_customer_id FROM profiles WHERE id = ${user.id}::uuid LIMIT 1`;
  const profile = rows[0] ?? null;

  if (!profile?.stripe_customer_id) {
    return NextResponse.json({ error: "No active subscription" }, { status: 400 });
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id as string,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/app/settings`,
  });

  return NextResponse.json({ url: session.url });
}
