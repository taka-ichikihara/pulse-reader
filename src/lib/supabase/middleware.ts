import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = [
  "/login",
  "/signup",
  "/auth/callback",
  "/api/cron",
  "/api/opml/export",
  "/api/stripe/webhook",
  "/pricing",
  "/app/payment",
  "/auth/confirm",
];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session — do NOT remove this call
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  const isPublic =
    PUBLIC_PATHS.some((p) => pathname.startsWith(p)) ||
    pathname === "/";

  void isPublic; // used implicitly via checks below

  // Redirect unauthenticated users from /app/* and /admin to /login
  if (!user && (pathname.startsWith("/app") || pathname.startsWith("/admin"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  // Paywall: verificar assinatura para rotas /app/* (exceto /app/payment/*)
  if (user && pathname.startsWith("/app") && !pathname.startsWith("/app/payment")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_status, trial_ends_at, is_admin")
      .eq("id", user.id)
      .single();

    if (profile && !profile.is_admin) {
      const status = profile.subscription_status;
      const trialEndsAt = profile.trial_ends_at ? new Date(profile.trial_ends_at) : null;
      const now = new Date();

      const blocked =
        status === "canceled" ||
        (status === "trialing" && trialEndsAt !== null && trialEndsAt < now);

      if (blocked) {
        const url = request.nextUrl.clone();
        url.pathname = "/pricing";
        url.searchParams.set("expired", "true");
        return NextResponse.redirect(url);
      }
    }
  }

  // Redirect authenticated users away from auth pages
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

  return supabaseResponse;
}
