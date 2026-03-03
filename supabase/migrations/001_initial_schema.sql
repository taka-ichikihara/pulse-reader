-- ============================================================
-- PulseReader — Initial Schema
-- ============================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================
-- TABLES
-- ============================================================

-- profiles: one-to-one with auth.users
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text,
  created_at  timestamptz not null default now()
);

-- folders
create table if not exists public.folders (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  created_at  timestamptz not null default now()
);

-- sources (RSS/Atom feeds)
create table if not exists public.sources (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references auth.users(id) on delete cascade,
  title                  text,
  feed_url               text not null,
  site_url               text,
  status                 text not null default 'ok' check (status in ('ok', 'error', 'pending')),
  last_fetched_at        timestamptz,
  fetch_interval_minutes int  not null default 30,
  last_error             text,
  created_at             timestamptz not null default now(),
  unique (user_id, feed_url)
);

-- folder_sources: many-to-many
create table if not exists public.folder_sources (
  folder_id  uuid not null references public.folders(id) on delete cascade,
  source_id  uuid not null references public.sources(id) on delete cascade,
  primary key (folder_id, source_id)
);

-- articles
create table if not exists public.articles (
  id           uuid primary key default gen_random_uuid(),
  source_id    uuid not null references public.sources(id) on delete cascade,
  guid         text,
  title        text not null,
  url          text not null,
  author       text,
  published_at timestamptz,
  summary      text,
  image_url    text,
  created_at   timestamptz not null default now(),
  unique (source_id, guid)
);

-- Non-unique index on url for lookups (dedupe fallback)
create index if not exists articles_url_idx on public.articles (url);

-- user_article_state: per-user read/saved state
create table if not exists public.user_article_state (
  user_id    uuid not null references auth.users(id) on delete cascade,
  article_id uuid not null references public.articles(id) on delete cascade,
  is_read    boolean not null default false,
  is_saved   boolean not null default false,
  read_at    timestamptz,
  saved_at   timestamptz,
  primary key (user_id, article_id)
);

-- ============================================================
-- INDEXES for query performance
-- ============================================================

create index if not exists sources_user_id_idx           on public.sources (user_id);
create index if not exists sources_last_fetched_idx      on public.sources (last_fetched_at);
create index if not exists articles_source_id_idx        on public.articles (source_id);
create index if not exists articles_published_at_idx     on public.articles (published_at desc);
create index if not exists uas_user_id_idx               on public.user_article_state (user_id);
create index if not exists uas_article_id_idx            on public.user_article_state (article_id);
create index if not exists uas_user_saved_idx            on public.user_article_state (user_id, is_saved) where is_saved = true;
create index if not exists uas_user_unread_idx           on public.user_article_state (user_id, is_read) where is_read = false;

-- Full-text search helper on articles
create index if not exists articles_title_fts_idx on public.articles using gin(to_tsvector('english', coalesce(title, '') || ' ' || coalesce(summary, '')));

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles          enable row level security;
alter table public.folders           enable row level security;
alter table public.sources           enable row level security;
alter table public.folder_sources    enable row level security;
alter table public.articles          enable row level security;
alter table public.user_article_state enable row level security;

-- ============================================================
-- POLICIES: profiles
-- ============================================================

create policy "Users can view own profile"
  on public.profiles for select
  using (id = auth.uid());

create policy "Users can update own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (id = auth.uid());

-- ============================================================
-- POLICIES: folders
-- ============================================================

create policy "Users can view own folders"
  on public.folders for select
  using (user_id = auth.uid());

create policy "Users can create folders"
  on public.folders for insert
  with check (user_id = auth.uid());

create policy "Users can update own folders"
  on public.folders for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can delete own folders"
  on public.folders for delete
  using (user_id = auth.uid());

-- ============================================================
-- POLICIES: sources
-- ============================================================

create policy "Users can view own sources"
  on public.sources for select
  using (user_id = auth.uid());

create policy "Users can create sources"
  on public.sources for insert
  with check (user_id = auth.uid());

create policy "Users can update own sources"
  on public.sources for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can delete own sources"
  on public.sources for delete
  using (user_id = auth.uid());

-- ============================================================
-- POLICIES: folder_sources
-- ============================================================

create policy "Users can view folder_sources for own folders"
  on public.folder_sources for select
  using (
    exists (
      select 1 from public.folders f
      where f.id = folder_id and f.user_id = auth.uid()
    )
  );

create policy "Users can insert folder_sources for own data"
  on public.folder_sources for insert
  with check (
    exists (
      select 1 from public.folders f
      where f.id = folder_id and f.user_id = auth.uid()
    )
    and
    exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  );

create policy "Users can delete folder_sources for own folders"
  on public.folder_sources for delete
  using (
    exists (
      select 1 from public.folders f
      where f.id = folder_id and f.user_id = auth.uid()
    )
  );

-- ============================================================
-- POLICIES: articles
-- ============================================================

-- Articles are global (shared), but users can only read articles
-- from sources they own.
create policy "Users can read articles from own sources"
  on public.articles for select
  using (
    exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  );

-- Only service role (cron) can insert/update articles
-- Client-side inserts go through API routes using service role key

-- ============================================================
-- POLICIES: user_article_state
-- ============================================================

create policy "Users can view own article states"
  on public.user_article_state for select
  using (user_id = auth.uid());

create policy "Users can insert own article states"
  on public.user_article_state for insert
  with check (user_id = auth.uid());

create policy "Users can update own article states"
  on public.user_article_state for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can delete own article states"
  on public.user_article_state for delete
  using (user_id = auth.uid());

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Trigger: after auth.users insert
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- GRANTS (for anon / authenticated roles)
-- ============================================================

grant usage on schema public to anon, authenticated;
grant all on public.profiles           to authenticated;
grant all on public.folders            to authenticated;
grant all on public.sources            to authenticated;
grant all on public.folder_sources     to authenticated;
grant select on public.articles        to authenticated;
grant all on public.user_article_state to authenticated;
