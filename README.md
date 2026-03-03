# PulseReader

Feedly-inspired RSS reader built with Next.js 15, Supabase, and TanStack Query.

## Stack

- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling:** TailwindCSS + custom design tokens
- **Auth + DB:** Supabase (Auth, Postgres, RLS)
- **Data fetching:** TanStack Query v5 (infinite scroll, optimistic updates)
- **Feed parsing:** rss-parser + fast-xml-parser (OPML)
- **Deploy:** Vercel (Cron every 15 min)

## Features

- Login / Sign up (Supabase Auth)
- Add RSS/Atom feeds by URL
- Folder organization with multi-source assignment
- **Today** — articles from last 7 days
- **Unread** — unread-only feed
- **Saved** — bookmarked articles
- Mark read/unread, save/unsave (optimistic UI)
- Article preview modal with summary + external link
- Full-text search (title + summary) with ILIKE
- Infinite scroll with cursor pagination
- Import / Export OPML
- Cron worker (`/api/cron/refresh-due`) — refreshes due feeds in parallel batches
- Manual refresh per source (`POST /api/sources/:id/refresh`)

## Setup

### 1. Clone & install

```bash
git clone ...
cd pulse-reader
npm install
```

### 2. Supabase project

1. Create a project at [supabase.com](https://supabase.com)
2. In **SQL editor**, run migrations in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_articles_service_role.sql`

### 3. Environment variables

Copy `.env.local.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
CRON_SECRET=any-random-string
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Database schema

| Table | Purpose |
|-------|---------|
| `profiles` | User profile, auto-created on signup |
| `folders` | Folder groups per user |
| `sources` | RSS/Atom feed sources per user |
| `folder_sources` | Many-to-many folders ↔ sources |
| `articles` | Normalized articles (shared, RLS via source ownership) |
| `user_article_state` | Per-user read/saved state |

All tables have RLS. Articles are writable only via the service-role key (used by API routes).

## API routes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/sources` | List user sources |
| POST | `/api/sources` | Add feed URL |
| DELETE | `/api/sources` | Delete sources (body: `{ids}`) |
| POST | `/api/sources/:id/refresh` | Refresh a single feed now |
| GET | `/api/articles` | Paginated article list with filters |
| PATCH | `/api/articles/:id/state` | Update read/saved state |
| GET | `/api/folders` | List folders with sources |
| POST | `/api/folders` | Create folder |
| PATCH | `/api/folders/:id` | Rename / set sources |
| DELETE | `/api/folders/:id` | Delete folder |
| POST | `/api/opml/import` | Import OPML (multipart or JSON) |
| GET | `/api/opml/export` | Export OPML download |
| POST | `/api/cron/refresh-due` | Cron: refresh all due feeds |

## Cron

On Vercel, `vercel.json` schedules `/api/cron/refresh-due` every 15 minutes.

For local testing:

```bash
curl -X POST http://localhost:3000/api/cron/refresh-due \
  -H "Authorization: Bearer your-cron-secret"
```

## Deploy to Vercel

```bash
vercel --prod
```

Set environment variables in Vercel dashboard (same as `.env.local`).

The `CRON_SECRET` env var protects the cron endpoint. Vercel also sends `x-vercel-cron-signature` automatically.
