import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe/client";
import { db } from "@/lib/db";
import Stripe from "stripe";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        const plan = session.metadata?.plan;
        if (!userId) break;

        await db`
          UPDATE profiles SET
            stripe_customer_id = ${session.customer as string},
            subscription_status = 'active',
            plan = ${plan ?? "monthly"}
          WHERE id = ${userId}::uuid
        `;
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;
        const subscriptionId = (invoice as { subscription?: string }).subscription;

        if (subscriptionId) {
          const sub = await stripe.subscriptions.retrieve(subscriptionId);
          const endsAt = new Date((sub as unknown as { current_period_end: number }).current_period_end * 1000).toISOString();

          await db`
            UPDATE profiles SET
              subscription_status = 'active',
              subscription_ends_at = ${endsAt}
            WHERE stripe_customer_id = ${customerId}
          `;
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        await db`
          UPDATE profiles SET subscription_status = 'past_due'
          WHERE stripe_customer_id = ${invoice.customer as string}
        `;
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await db`
          UPDATE profiles SET subscription_status = 'canceled', plan = 'free'
          WHERE stripe_customer_id = ${sub.customer as string}
        `;
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const rawSub = sub as unknown as { status: string; current_period_end: number; customer: string };
        const status =
          rawSub.status === "trialing" ? "trialing"
          : rawSub.status === "active" ? "active"
          : rawSub.status === "past_due" ? "past_due"
          : rawSub.status === "canceled" ? "canceled"
          : "paused";

        await db`
          UPDATE profiles SET
            subscription_status = ${status},
            subscription_ends_at = ${new Date(rawSub.current_period_end * 1000).toISOString()}
          WHERE stripe_customer_id = ${rawSub.customer}
        `;
        break;
      }
    }

    await db`
      INSERT INTO subscription_events (stripe_event_id, event_type, payload)
      VALUES (${event.id}, ${event.type}, ${db.json(JSON.parse(JSON.stringify(event.data.object)))})
      ON CONFLICT (stripe_event_id) DO NOTHING
    `;

  } catch (err) {
    console.error(`Webhook handler error for ${event.type}:`, err);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
