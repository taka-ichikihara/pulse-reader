import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not set");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const PLANS = {
  monthly: {
    priceId: process.env.STRIPE_PRICE_ID_MONTHLY!,
    name: "Mensal",
    price: 29,
    interval: "mês",
    description: "Cobrança mensal",
  },
  annual: {
    priceId: process.env.STRIPE_PRICE_ID_ANNUAL!,
    name: "Anual",
    price: 249,
    interval: "ano",
    pricePerMonth: 20.75,
    description: "Cobrança anual — economia de 28%",
  },
} as const;

export type PlanKey = keyof typeof PLANS;
