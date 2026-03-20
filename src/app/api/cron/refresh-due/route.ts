import { NextRequest, NextResponse } from "next/server";
import { getDueSources, refreshSource } from "@/lib/feed/refresher";
import type { Source } from "@/types";

const MAX_CONCURRENT = 5;
const MAX_SOURCES = 100;

export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const isVercelCron = request.headers.get("x-vercel-cron-signature") != null;
  const isBearerAuth = cronSecret && request.headers.get("authorization") === `Bearer ${cronSecret}`;

  if (!isVercelCron && !isBearerAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let dueSources: Source[];
  try {
    dueSources = await getDueSources();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[cron/refresh-due] getDueSources failed:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  const sources = dueSources.slice(0, MAX_SOURCES);
  console.log(`[cron/refresh-due] ${sources.length} sources due`);

  const results = [];
  for (let i = 0; i < sources.length; i += MAX_CONCURRENT) {
    const chunk = sources.slice(i, i + MAX_CONCURRENT);
    const settled = await Promise.allSettled(chunk.map((s) => refreshSource(s)));
    for (const r of settled) {
      results.push(r.status === "fulfilled" ? r.value : { error: String(r.reason) });
    }
  }

  const successful = results.filter((r) => !("error" in r) || !r.error).length;
  return NextResponse.json({
    data: { total: sources.length, successful, failed: results.length - successful, results },
  });
}

export async function GET(request: NextRequest) { return POST(request); }
