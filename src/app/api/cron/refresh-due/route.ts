import { NextRequest, NextResponse } from "next/server";
import { createServiceClientDirect } from "@/lib/supabase/server";
import { getDueSources, refreshSource } from "@/lib/feed/refresher";

const MAX_CONCURRENT = 5; // run up to 5 feeds in parallel
const MAX_SOURCES = 100; // cap per cron run

/**
 * POST /api/cron/refresh-due
 *
 * Called by Vercel Cron (or external cron) every N minutes.
 * Refreshes all sources across all users that are due.
 *
 * Authorization: Bearer {CRON_SECRET}
 */
export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  // Allow Vercel Cron (sends x-vercel-cron-signature) or Bearer token
  const isVercelCron = request.headers.get("x-vercel-cron-signature") != null;
  const isBearerAuth = cronSecret && authHeader === `Bearer ${cronSecret}`;

  if (!isVercelCron && !isBearerAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClientDirect();

  let dueSources;
  try {
    dueSources = await getDueSources(supabase);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[cron/refresh-due] getDueSources failed:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  // Cap to MAX_SOURCES
  const sources = dueSources.slice(0, MAX_SOURCES);
  console.log(`[cron/refresh-due] ${sources.length} sources due for refresh`);

  const results = [];

  // Process in chunks of MAX_CONCURRENT
  for (let i = 0; i < sources.length; i += MAX_CONCURRENT) {
    const chunk = sources.slice(i, i + MAX_CONCURRENT);
    const chunkResults = await Promise.allSettled(
      chunk.map((s) => refreshSource(supabase, s))
    );

    for (const r of chunkResults) {
      if (r.status === "fulfilled") {
        results.push(r.value);
      } else {
        console.error("[cron/refresh-due] refresh error:", r.reason);
        results.push({ error: String(r.reason) });
      }
    }
  }

  const successful = results.filter((r) => !("error" in r) || !r.error).length;
  const failed = results.length - successful;

  return NextResponse.json({
    data: {
      total: sources.length,
      successful,
      failed,
      results,
    },
  });
}

// Allow GET for Vercel Cron (which can also send GET)
export async function GET(request: NextRequest) {
  return POST(request);
}
