-- ============================================================
-- Grant service_role full access to articles (for cron worker)
-- ============================================================

-- Service role bypasses RLS by default; explicit grants not needed
-- but we document it for clarity.

-- Allow authenticated users to upsert their own article states via API
-- (API routes use service_role key for article writes)

-- Additional composite index for cron queries
create index if not exists sources_due_fetch_idx
  on public.sources (last_fetched_at, fetch_interval_minutes)
  where status != 'error';

comment on table public.articles is 'RSS/Atom articles — inserts/updates done by server-side cron only';
comment on table public.user_article_state is 'Per-user read/saved state for articles';
comment on table public.sources is 'User-owned RSS/Atom feed sources';
