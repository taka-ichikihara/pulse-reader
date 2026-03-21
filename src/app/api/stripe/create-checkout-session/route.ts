import { NextRequest, NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { stripe, PLANS, type PlanKey } from "@/lib/stripe/client";
import Stripe from "stripe";

export async function POST(request: NextRequest) {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const plan = body.plan as PlanKey;

  if (!plan || !PLANS[plan]) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  const rows = await db`SELECT stripe_customer_id FROM profiles WHERE id = ${user.id} LIMIT 1`;
  const profile = rows[0] ?? null;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL!;
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

  const baseParams: Stripe.Checkout.SessionCreateParams = {
    mode: "subscription",
    line_items: [{ price: PLANS[plan].priceId, quantity: 1 }],
    success_url: `${appUrl}${basePath}/app/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}${basePath}/pricing?canceled=true`,
    subscription_data: {
      trial_period_days: 7,
      metadata: { user_id: user.id, plan },
    },
    metadata: { user_id: user.id, plan },
    allow_promotion_codes: true,
  };

  const sessionParams: Stripe.Checkout.SessionCreateParams =
    profile?.stripe_customer_id
      ? { ...baseParams, customer: profile.stripe_customer_id as string }
      : { ...baseParams, customer_email: user.email };

  const session = await stripe.checkout.sessions.create(sessionParams);

  return NextResponse.json({ url: session.url });
}
