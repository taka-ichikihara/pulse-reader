import { NextRequest, NextResponse } from "next/server";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * GET /auth/confirm
 * Better-auth lida com verificação de email via /api/auth/verify-email.
 * Esta rota redireciona para compatibilidade com links antigos.
 */
export async function GET(request: NextRequest) {
  const next = new URL(request.url).searchParams.get("next") ?? "/app/today";
  return NextResponse.redirect(new URL(BASE_PATH + next, request.url));
}
