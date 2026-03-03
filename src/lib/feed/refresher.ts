import { parseFeed, discoverFeedUrl } from "./parser";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Source } from "@/types";

export interface RefreshResult {
  source_id: string;
  inserted: number;
  skipped: number;
  error?: string;
}

/** Refresh a single source: fetch feed, upsert articles, update source status */
export async function refreshSource(
  supabase: SupabaseClient,
  source: Source
): Promise<RefreshResult> {
  console.log(`[refresher] Starting refresh for source ${source.id} — ${source.feed_url}`);

  let feedUrl = source.feed_url;
  let parsed;
  try {
    parsed = await parseFeed(feedUrl);
  } catch (firstErr) {
    // Tenta auto-descoberta: talvez a URL seja uma homepage, não um feed
    const discovered = await discoverFeedUrl(feedUrl);
    if (discovered && discovered !== feedUrl) {
      try {
        parsed = await parseFeed(discovered);
        feedUrl = discovered;
        // Atualiza a URL do feed no banco
        await supabase
          .from("sources")
          .update({ feed_url: feedUrl })
          .eq("id", source.id);
        console.log(`[refresher] Auto-discovered feed URL for ${source.id}: ${feedUrl}`);
      } catch (secondErr) {
        const msg = secondErr instanceof Error ? secondErr.message : String(secondErr);
        const shortMsg = msg.slice(0, 250);
        await supabase
          .from("sources")
          .update({ status: "error", last_error: shortMsg })
          .eq("id", source.id);
        console.error(`[refresher] Failed after discovery for ${source.id}: ${shortMsg}`);
        return { source_id: source.id, inserted: 0, skipped: 0, error: shortMsg };
      }
    } else {
      const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
      const shortMsg = msg.slice(0, 250);
      await supabase
        .from("sources")
        .update({ status: "error", last_error: shortMsg })
        .eq("id", source.id);
      console.error(`[refresher] Failed to parse ${feedUrl}: ${shortMsg}`);
      return { source_id: source.id, inserted: 0, skipped: 0, error: shortMsg };
    }
  }

  // Update source metadata
  await supabase
    .from("sources")
    .update({
      title: parsed.title ?? source.title,
      site_url: parsed.site_url ?? source.site_url,
      status: "ok",
      last_error: null,
      last_fetched_at: new Date().toISOString(),
    })
    .eq("id", source.id);

  if (!parsed.items.length) {
    console.log(`[refresher] No items in feed for ${source.feed_url}`);
    return { source_id: source.id, inserted: 0, skipped: 0 };
  }

  // Upsert articles in batches of 50 to avoid payload limits
  const BATCH = 50;
  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < parsed.items.length; i += BATCH) {
    const batch = parsed.items.slice(i, i + BATCH).map((item) => ({
      source_id: source.id,
      guid: item.guid,
      title: item.title,
      url: item.url,
      author: item.author,
      published_at: item.published_at?.toISOString() ?? null,
      summary: item.summary,
      content_html: item.content_html,
      image_url: item.image_url,
    }));

    const { data, error } = await supabase
      .from("articles")
      .upsert(batch, {
        onConflict: "source_id,guid",
        ignoreDuplicates: true,
      })
      .select("id");

    if (error) {
      console.error(`[refresher] Upsert error for source ${source.id}:`, error.message);
      // Don't fail the whole refresh for a batch error
    } else {
      inserted += data?.length ?? 0;
      skipped += batch.length - (data?.length ?? 0);
    }
  }

  console.log(
    `[refresher] Source ${source.id}: inserted=${inserted}, skipped=${skipped}`
  );

  return { source_id: source.id, inserted, skipped };
}

/** Find sources that are due for refresh (last_fetched_at + interval <= now) */
export async function getDueSources(supabase: SupabaseClient): Promise<Source[]> {
  const { data, error } = await supabase
    .from("sources")
    .select("*")
    .or(
      `last_fetched_at.is.null,last_fetched_at.lt.${new Date(
        Date.now() - 0
      ).toISOString()}`
    )
    .order("last_fetched_at", { ascending: true, nullsFirst: true });

  if (error) {
    throw new Error(`Failed to query due sources: ${error.message}`);
  }

  // Filter in JS: due = never fetched OR last_fetched + interval <= now
  const now = Date.now();
  return (data ?? []).filter((s: Source) => {
    if (!s.last_fetched_at) return true;
    const nextFetch =
      new Date(s.last_fetched_at).getTime() + s.fetch_interval_minutes * 60_000;
    return nextFetch <= now;
  });
}
