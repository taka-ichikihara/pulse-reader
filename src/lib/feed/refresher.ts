import { parseFeed, discoverFeedUrl } from "./parser";
import { db } from "@/lib/db";
import type { Source } from "@/types";

export interface RefreshResult {
  source_id: string;
  inserted: number;
  skipped: number;
  error?: string;
}

export async function refreshSource(source: Source): Promise<RefreshResult> {
  console.log(`[refresher] Starting refresh for source ${source.id} — ${source.feed_url}`);

  let feedUrl = source.feed_url;
  let parsed;

  try {
    parsed = await parseFeed(feedUrl);
  } catch (firstErr) {
    const discovered = await discoverFeedUrl(feedUrl);
    if (discovered && discovered !== feedUrl) {
      try {
        parsed = await parseFeed(discovered);
        feedUrl = discovered;
        await db`UPDATE sources SET feed_url = ${feedUrl} WHERE id = ${source.id}::uuid`;
        console.log(`[refresher] Auto-discovered feed URL for ${source.id}: ${feedUrl}`);
      } catch (secondErr) {
        const shortMsg = (secondErr instanceof Error ? secondErr.message : String(secondErr)).slice(0, 250);
        await db`UPDATE sources SET status = 'error', last_error = ${shortMsg} WHERE id = ${source.id}::uuid`;
        return { source_id: source.id, inserted: 0, skipped: 0, error: shortMsg };
      }
    } else {
      const shortMsg = (firstErr instanceof Error ? firstErr.message : String(firstErr)).slice(0, 250);
      await db`UPDATE sources SET status = 'error', last_error = ${shortMsg} WHERE id = ${source.id}::uuid`;
      return { source_id: source.id, inserted: 0, skipped: 0, error: shortMsg };
    }
  }

  await db`
    UPDATE sources SET
      title = ${parsed.title ?? source.title},
      site_url = ${parsed.site_url ?? source.site_url},
      status = 'ok', last_error = NULL,
      last_fetched_at = ${new Date().toISOString()}
    WHERE id = ${source.id}::uuid
  `;

  if (!parsed.items.length) return { source_id: source.id, inserted: 0, skipped: 0 };

  const BATCH = 50;
  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < parsed.items.length; i += BATCH) {
    const batch = parsed.items.slice(i, i + BATCH).map((item) => ({
      source_id: source.id,
      guid: item.guid,
      title: item.title,
      url: item.url,
      author: item.author ?? null,
      published_at: item.published_at?.toISOString() ?? null,
      summary: item.summary ?? null,
      content_html: item.content_html ?? null,
      image_url: item.image_url ?? null,
    }));

    try {
      const result = await db`
        INSERT INTO articles ${db(batch)}
        ON CONFLICT (source_id, guid) DO UPDATE SET
          image_url = CASE
            WHEN articles.image_url IS NULL THEN EXCLUDED.image_url
            ELSE articles.image_url
          END
        RETURNING id
      `;
      inserted += result.length;
      skipped += batch.length - result.length;
    } catch (err) {
      console.error(`[refresher] Upsert error for source ${source.id}:`, err instanceof Error ? err.message : err);
    }
  }

  console.log(`[refresher] Source ${source.id}: inserted=${inserted}, skipped=${skipped}`);
  return { source_id: source.id, inserted, skipped };
}

export async function getDueSources(): Promise<Source[]> {
  const rows = await db`
    SELECT * FROM sources
    WHERE last_fetched_at IS NULL
       OR last_fetched_at < NOW() - (fetch_interval_minutes * INTERVAL '1 minute')
    ORDER BY last_fetched_at ASC NULLS FIRST
  `;
  return rows as unknown as Source[];
}
