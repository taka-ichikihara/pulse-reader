-- Migration 003: Add content_html to articles
-- Stores the full article HTML (content:encoded from RSS feed)

ALTER TABLE articles ADD COLUMN IF NOT EXISTS content_html TEXT;
