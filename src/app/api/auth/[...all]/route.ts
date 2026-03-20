import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { NextRequest, NextResponse } from "next/server";

const { GET: _GET, POST: _POST } = toNextJsHandler(auth);

async function handler(request: NextRequest) {
  console.log(`[auth-route] ${request.method} ${request.url}`);
  try {
    const res = await (request.method === "GET" ? _GET(request) : _POST(request));
    const clone = res.clone();
    const body = await clone.text().catch(() => "");
    console.log(`[auth-route] response: ${res.status} body: ${body.slice(0, 200)}`);
    return res;
  } catch (err) {
    console.error("[auth-route] error:", err instanceof Error ? err.stack : err);
    return NextResponse.json({ error: "Auth handler failed" }, { status: 500 });
  }
}

export const GET = handler;
export const POST = handler;
