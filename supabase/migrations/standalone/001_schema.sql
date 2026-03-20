-- ============================================================
-- PulseReader — Standalone Postgres Schema
-- Sem Supabase: sem RLS, sem auth.users, sem roles Supabase
--
-- ORDEM DE APLICAÇÃO:
--   1. Este arquivo (001_schema.sql) — tabelas da aplicação
--   NOTE: better-auth cria suas próprias tabelas (users, session,
--         account, verification) automaticamente na primeira execução.
--         As FKs deste schema apontam para a tabela "users" do better-auth.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- PROFILES — dados de billing/subscription por usuário
-- ============================================================

CREATE TABLE IF NOT EXISTS profiles (
  id                   UUID        PRIMARY KEY,   -- mesmo UUID do users.id (better-auth)
  email                TEXT,
  name                 TEXT,
  stripe_customer_id   TEXT,
  subscription_status  TEXT        NOT NULL DEFAULT 'trialing'
    CHECK (subscription_status IN ('trialing','active','past_due','canceled','paused')),
  trial_ends_at        TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
  subscription_ends_at TIMESTAMPTZ,
  plan                 TEXT        NOT NULL DEFAULT 'free'
    CHECK (plan IN ('free','monthly','annual')),
  is_admin             BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- FOLDERS
-- ============================================================

CREATE TABLE IF NOT EXISTS folders (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL,   -- FK adicionada após better-auth criar users
  name       TEXT        NOT NULL,
  color      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- SOURCES (RSS/Atom feeds)
-- ============================================================

CREATE TABLE IF NOT EXISTS sources (
  id                     UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                UUID        NOT NULL,
  title                  TEXT,
  feed_url               TEXT        NOT NULL,
  site_url               TEXT,
  status                 TEXT        NOT NULL DEFAULT 'ok'
    CHECK (status IN ('ok','error','pending')),
  last_fetched_at        TIMESTAMPTZ,
  fetch_interval_minutes INT         NOT NULL DEFAULT 30,
  last_error             TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, feed_url)
);

-- ============================================================
-- FOLDER_SOURCES (many-to-many)
-- ============================================================

CREATE TABLE IF NOT EXISTS folder_sources (
  folder_id UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  source_id UUID NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  PRIMARY KEY (folder_id, source_id)
);

-- ============================================================
-- ARTICLES
-- ============================================================

CREATE TABLE IF NOT EXISTS articles (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id    UUID        NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  guid         TEXT,
  title        TEXT        NOT NULL,
  url          TEXT        NOT NULL,
  author       TEXT,
  published_at TIMESTAMPTZ,
  summary      TEXT,
  content_html TEXT,
  image_url    TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_id, guid)
);

-- ============================================================
-- USER_ARTICLE_STATE
-- ============================================================

CREATE TABLE IF NOT EXISTS user_article_state (
  user_id    UUID        NOT NULL,
  article_id UUID        NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  is_read    BOOLEAN     NOT NULL DEFAULT FALSE,
  is_saved   BOOLEAN     NOT NULL DEFAULT FALSE,
  read_at    TIMESTAMPTZ,
  saved_at   TIMESTAMPTZ,
  PRIMARY KEY (user_id, article_id)
);

-- ============================================================
-- SUBSCRIPTION_EVENTS (log de webhooks Stripe)
-- ============================================================

CREATE TABLE IF NOT EXISTS subscription_events (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        REFERENCES profiles(id) ON DELETE SET NULL,
  stripe_event_id TEXT        UNIQUE NOT NULL,
  event_type      TEXT        NOT NULL,
  payload         JSONB,
  processed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS sources_user_id_idx
  ON sources (user_id);

CREATE INDEX IF NOT EXISTS sources_last_fetched_idx
  ON sources (last_fetched_at);

CREATE INDEX IF NOT EXISTS sources_due_fetch_idx
  ON sources (last_fetched_at, fetch_interval_minutes)
  WHERE status != 'error';

CREATE INDEX IF NOT EXISTS articles_url_idx
  ON articles (url);

CREATE INDEX IF NOT EXISTS articles_source_id_idx
  ON articles (source_id);

CREATE INDEX IF NOT EXISTS articles_published_at_idx
  ON articles (published_at DESC);

CREATE INDEX IF NOT EXISTS articles_title_fts_idx
  ON articles USING gin(
    to_tsvector('english', coalesce(title,'') || ' ' || coalesce(summary,''))
  );

CREATE INDEX IF NOT EXISTS uas_user_id_idx
  ON user_article_state (user_id);

CREATE INDEX IF NOT EXISTS uas_article_id_idx
  ON user_article_state (article_id);

CREATE INDEX IF NOT EXISTS uas_user_saved_idx
  ON user_article_state (user_id, is_saved)
  WHERE is_saved = TRUE;

CREATE INDEX IF NOT EXISTS uas_user_unread_idx
  ON user_article_state (user_id, is_read)
  WHERE is_read = FALSE;

CREATE INDEX IF NOT EXISTS profiles_subscription_status_idx
  ON profiles (subscription_status);

CREATE UNIQUE INDEX IF NOT EXISTS profiles_stripe_customer_id_idx
  ON profiles (stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;

-- ============================================================
-- TRIGGER: updated_at automático
-- ============================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- SEED: admin
-- Executar após primeiro login do admin:
--   UPDATE profiles SET is_admin = TRUE
--   WHERE email = 'taka.ichikihara@gmail.com';
-- ============================================================
