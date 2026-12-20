# ALIX Deployment Guide

ALIX runs in two modes: **local development** (Node.js + local SQLite) and
**production** (Cloudflare Workers + D1/R2/KV/Durable Objects).

## 1. Prerequisites

| Tool | Version | Needed for |
|---|---|---|
| Node.js | ≥ 22 (uses `node:sqlite`) | local dev, builds, packaging |
| npm | ≥ 10 (workspaces) | everything |
| Wrangler CLI | ≥ 3.75 (`npx wrangler`) | Cloudflare deployment |

## 2. Local development

```bash
# 1. Install workspace dependencies
npm install

# 2. Start backend + frontend together
npm run dev
#   Backend  → http://localhost:8787  (API + WebSocket /ws)
#   Frontend → http://localhost:8080  (Vite dev server, proxies /api and /ws)

# Or start them separately
npm run dev:backend
npm run dev:frontend
```

On first boot the backend automatically:

1. Creates `database/alix.db` (SQLite, WAL mode, foreign keys ON),
2. Applies `database/migrations/0001_initial_schema.sql`,
3. Seeds `database/seeds/seed.sql` (demo community data).

Manual database commands:

```bash
npm run db:migrate   # apply all migrations in order
npm run db:seed      # re-run the seed
```

Environment variables (optional, see `backend/src/local-server.ts`):

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8787` | Backend port |
| `JWT_SECRET` | dev fallback secret | Signing key — **set a strong one** |

Log in at `http://localhost:8080` with the seeded demo accounts
(see `docs/api.md` → Demo accounts).

## 3. Production build

```bash
npm run build
```

Builds all three workspaces in order — `shared` → `backend` → `frontend`:

- `shared/dist` — compiled types/schemas
- `backend/dist` — compiled Worker code (tsc)
- `frontend/dist` — static SPA bundle, deploy to any static host

## 4. Deploying the backend to Cloudflare Workers

The Worker entry point is `backend/src/index.ts` (configured in
`backend/wrangler.toml`, name `alix-api`).

### 4.1 Provision the Cloudflare resources

```bash
cd backend

# D1 database (posts/users/messages/etc.)
npx wrangler d1 create alix-db

# R2 bucket (photos & videos)
npx wrangler r2 bucket create alix-media

# KV namespace (cache)
npx wrangler kv namespace create KV

# Durable Objects for real-time chat & calls
# (enabled via wrangler.toml [durable_objects] + [[migrations]] tag v1:
#  ChatRoom, CallRoom)
```

### 4.2 Wire the bindings into `backend/wrangler.toml`

Replace the placeholder IDs produced above:

```toml
[[d1_databases]]
binding = "DB"
database_name = "alix-db"
database_id = "<from wrangler d1 create>"

[[r2_buckets]]
binding = "MEDIA_BUCKET"
bucket_name = "alix-media"

[[kv_namespaces]]
binding = "KV"
id = "<from wrangler kv namespace create>"
```

### 4.3 Apply the production database schema

```bash
# Apply migrations to remote D1 (runs every *.sql in database/migrations)
npx wrangler d1 execute alix-db --remote \
  --file ../database/migrations/0001_initial_schema.sql

# Optional: seed remote demo data
npx wrangler d1 execute alix-db --remote --file ../database/seeds/seed.sql
```

### 4.4 Set secrets and deploy

```bash
# Never commit real secrets — use wrangler secret:
npx wrangler secret put JWT_SECRET

npx wrangler deploy
```

The API will be live at `https://alix-api.<your-subdomain>.workers.dev`
(or your custom domain/routes). Health check: `GET /api/health`.

## 5. Deploying the frontend

`frontend/dist` is a static bundle — it can be hosted anywhere (Cloudflare
Pages, Netlify, S3 + CDN, nginx…). The only requirement is that `/api` and
`/ws` are routed to the deployed Worker, e.g. for Cloudflare Pages:

| Path | Destination |
|---|---|
| `/api/*` | `https://alix-api.<subdomain>.workers.dev/api/*` |
| `/ws` | `https://alix-api.<subdomain>.workers.dev/ws` |
| everything else | SPA fallback to `index.html` |

Build with a specific base path if you host under a sub-path:
`vite build --base=/alix/`.

## 6. Packaging a distributable ZIP

```bash
npm run package
```

Runs the full build and then `scripts/create-zip.mjs`, which:

1. Copies source, config, database schema/seeds, docs and the prebuilt
   `frontend/dist` into a staging folder (excludes `node_modules`,
   `backend/dist`, `shared/dist`, dev databases, uploads),
2. Produces `release/alix-platform-v<version>.zip` (max compression),
3. Prints a summary with size and file count.

Consumers of the archive just need:

```bash
unzip alix-platform-v1.0.0.zip && cd alix-platform-v1.0.0
npm install
npm run dev
```

## 7. Verification checklist

- `npx tsx src/scripts/test-e2e.ts` (from `backend/`) — 14-check integration
  suite: health, login, profile, feed, post create/like/comment, stories,
  reels, DMs, calls, search, admin stats.
- `GET /` — returns platform metadata with `status: "online"`.
- `GET /api/health` — returns `{ "status": "ok" }`.
- Frontend: log in with a demo account, create a post, open Messages
  (WebSocket), check Notifications and Reels pages.

## 8. Production hardening notes

- **JWT secret** — always set via `wrangler secret put JWT_SECRET`; the
  checked-in default is for local development only.
- **Password reset tokens** — in production, deliver the token by email
  instead of returning it in the API response (see
  `backend/src/routes/auth.ts` → `/forgot-password`, and
  `docs/architecture.md` → Key flows).
- **CORS** — `backend/src/index.ts` currently reflects any origin; restrict
  `origin` to your deployed frontend domain(s) before going live.
- **Media limits** — enforced per `shared/src/constants.ts`
  (15 MB images, 100 MB videos, 10 items per post).
