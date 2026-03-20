import { NextRequest, NextResponse } from "next/server";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * GET /auth/callback
 * Better-auth lida com OAuth internamente via /api/auth/callback/:provider.
 * Esta rota trata redirecionamentos legados e de fallback.
 */
export async function GET(request: NextRequest) {
  const next = new URL(request.url).searchParams.get("next") ?? "/app/today";
  return NextResponse.redirect(new URL(BASE_PATH + next, request.url));
}
