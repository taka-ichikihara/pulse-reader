import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const PUBLIC_PATHS = [
  "/login",
  "/signup",
  "/auth/callback",
  "/api/cron",
  "/api/auth",
  "/api/stripe/webhook",
  "/pricing",
  "/app/payment",
  "/auth/confirm",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isPublic =
    pathname === "/" ||
    PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  const session = await auth.api.getSession({ headers: request.headers });
  const user = session?.user ?? null;

  // Redirecionar não autenticados para /login
  if (!user && !isPublic && (pathname.startsWith("/app") || pathname.startsWith("/admin"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  // Paywall — verificar assinatura para rotas /app/* (exceto /app/payment/*)
  if (user && pathname.startsWith("/app") && !pathname.startsWith("/app/payment")) {
    const { db } = await import("@/lib/db");
    const profiles = await db`
      SELECT subscription_status, trial_ends_at, is_admin
      FROM profiles WHERE id = ${user.id}::uuid LIMIT 1
    `;
    const profile = profiles[0];

    if (profile && !profile.is_admin) {
      const status = profile.subscription_status as string;
      const trialEndsAt = profile.trial_ends_at ? new Date(profile.trial_ends_at as string) : null;
      const blocked =
        status === "canceled" ||
        (status === "trialing" && trialEndsAt !== null && trialEndsAt < new Date());

      if (blocked) {
        const url = request.nextUrl.clone();
        url.pathname = "/pricing";
        url.searchParams.set("expired", "true");
        return NextResponse.redirect(url);
      }
    }
  }

  // Redirecionar autenticados das páginas de auth
  if (user && (pathname === "/login" || pathname === "/signup")) {
    const redirectTo = request.nextUrl.searchParams.get("redirectTo") ?? "/app/today";
    const url = request.nextUrl.clone();
    url.pathname = redirectTo;
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Root redirect
  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = user ? "/app/today" : "/login";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const runtime = "nodejs";

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
