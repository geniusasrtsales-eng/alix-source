# ALIX Platform Architecture

> ALIX is a modern, youthful, high-performance social networking platform.
> Design direction: **Electric Nature** — deep navy, electric blue & emerald.

## 1. System Overview

ALIX is an npm-workspaces monorepo made of three deployable/shareable packages:

```
alix-platform/
├── shared/     # @alix/shared — types, Zod schemas, brand constants
├── backend/    # @alix/backend — Hono API (Cloudflare Workers + local Node server)
├── frontend/   # @alix/frontend — React SPA (Vite + Tailwind)
├── database/   # D1/SQLite migrations and seed data
├── docs/       # architecture, API reference, deployment guides
└── scripts/    # packaging tooling (create-zip.mjs)
```

The same backend source runs in **two modes**:

| Mode | Runtime | Entry point | Data layer |
|---|---|---|---|
| **Local development** | Node.js (`@hono/node-server`) | `backend/src/local-server.ts` | Local SQLite via `node:sqlite` wrapped in a D1-compatible adapter |
| **Production** | Cloudflare Workers (`wrangler`) | `backend/src/index.ts` | Cloudflare D1 (SQLite) |

This is achieved with a **D1-compatibility adapter** (`backend/src/utils/db.ts`):
`createLocalD1()` returns an object implementing `prepare()`, `bind()`, `all()`,
`first()`, `run()`, `batch()` and `exec()` on top of Node's `DatabaseSync`.
All route code is written against the D1 interface and never knows which runtime
it is in. In local mode a gateway wrapper injects the local bindings into
`c.env` before the real app handles the request.

## 2. Backend

**Stack:** Hono v4, Zod validation, `jose` JWT, native Web Crypto for hashing.

### 2.1 Route modules (`backend/src/routes/`)

| Module | Mount path | Responsibility |
|---|---|---|
| `auth.ts` | `/api/auth` | register, login, session, password reset |
| `users.ts` | `/api/users` | profiles, follower lists, suggestions |
| `follow.ts` | `/api` | follow/unfollow, follow requests, block, mute |
| `posts.ts` | `/api/posts` | feed, CRUD, likes, comments, saves |
| `stories.ts` | `/api/stories` | 24-hour stories, views, reactions |
| `reels.ts` | `/api/reels` | vertical short-video feed |
| `conversations.ts` | `/api/conversations` | DMs, group chats, message history |
| `calls.ts` | `/api/calls` | voice/video call lifecycle |
| `notifications.ts` | `/api/notifications` | notification feed and read state |
| `search.ts` | `/api/search` | query search + explore feed |
| `audio.ts` | `/api/audio` | licensed audio track library |
| `media.ts` | `/api/media` | upload + serve media (R2 in prod, local dir in dev) |
| `moderation.ts` | `/api/moderation` | user reports, resolution, audit logs |
| `admin.ts` | `/api/admin` | platform stats, user management, settings |

### 2.2 Middleware (`backend/src/middleware/auth.ts`)

- `authMiddleware` — requires a valid JWT (from `Authorization: Bearer` header or
  `alix_token` cookie); re-validates the user against the DB on every request
  (rejects banned/deactivated accounts).
- `optionalAuthMiddleware` — attaches the user when a token exists, otherwise continues anonymously (used by the public feed/explore endpoints).
- `requireAdminMiddleware` — restricts a route to `admin`/`moderator` roles.

### 2.3 Durable Objects (`backend/src/durable-objects/`)

- `ChatRoom` — authoritative real-time chat state per conversation.
- `CallRoom` — WebRTC signalling coordinator per call.

In **local development** these are replaced by a plain `ws` WebSocket server
(`local-server.ts`, endpoint `ws://localhost:8787/ws?room=<id>&userId=<id>`)
that broadcasts messages to all sockets in the same room.

### 2.4 Storage

- **Cloudflare R2** (`MEDIA_BUCKET` binding) — media assets in production.
- **Local filesystem** (`backend/uploads/`) — media in local dev; the same
  `/api/media/upload` endpoint transparently falls back to disk writes.

## 3. Frontend

**Stack:** React 18, Vite 5, TypeScript, Tailwind CSS 3, React Router 6,
TanStack React Query 5, Zustand 4, `lucide-react` icons.

```
frontend/src/
├── App.tsx            # route shell + auth gating (3 route groups)
├── pages/             # 22 page components
├── components/        # Navigation, PostCard, StoryTray, StoryViewerModal,
│                      # StoryCreatorModal, CreatePostModal, CallModal,
│                      # ReportModal, Logo
├── services/api.ts    # ApiClient — fetch wrapper with token injection
├── stores/            # Zustand stores: authStore (session), callStore (WebRTC)
└── index.css          # Tailwind + Electric Nature theme tokens
```

### 3.1 Route groups

1. **Unauthenticated** (`/welcome`, `/login`, `/register`, `/forgot-password`)
   and public legal pages (`/legal/*`) — no app shell.
2. **Authenticated app** — sidebar navigation shell wrapping home, search,
   explore, reels, messages, notifications, profile, saved, settings, admin,
   moderation.
3. **Wildcard** → landing redirect (anon) or 404 page (authed).

### 3.2 State management

- `authStore` — persists the session token to `localStorage` (`alix_token`),
  hydrates the current user on boot via `GET /api/auth/me`.
- `callStore` — WebRTC peer connection state for the global `CallModal`
  overlay (calls survive route navigation).
- React Query — all server data (feeds, profiles, conversations, etc.).

## 4. Shared package (`shared/src`)

- `types.ts` — domain types (`User`, `Post`, `Story`, `Reel`,
  `Conversation`, `Message`, `Notification`, `AudioTrack`, `AdminStats`,
  `Report`, …).
- `schemas.ts` — Zod schemas used by **both** backend validation and frontend
  form validation (single source of truth).
- `constants.ts` — brand colours, platform limits (max post media = 10,
  max image 15 MB, max video 100 MB, story duration 24 h, …) and route map.

## 5. Data model (`database/migrations/0001_initial_schema.sql`)

38 tables grouped by domain, all with UUID primary keys and ISO-8601
timestamps:

| Domain | Tables |
|---|---|
| Identity | `users`, `user_profiles`, `user_settings`, `user_sessions`, `email_verifications`, `password_resets` |
| Social graph | `follows`, `follow_requests`, `blocked_users`, `muted_users` |
| Content | `posts`, `post_media`, `post_likes`, `comments`, `comment_likes`, `saved_posts`, `post_tags`, `hashtags`, `post_hashtags` |
| Ephemeral | `stories`, `story_views`, `story_reactions` |
| Video | `reels`, `reel_likes`, `reel_comments`, `reel_saves` |
| Messaging | `conversations`, `conversation_members`, `messages`, `message_reactions` |
| Realtime calls | `calls`, `call_participants`, `call_events` |
| Engagement | `notifications`, `notification_preferences` |
| Trust & safety | `reports`, `moderation_actions`, `audit_logs` |
| Infrastructure | `audio_tracks`, `audio_licences`, `media_assets`, `application_settings` |

Denormalised counters (`likes_count`, `comments_count`) keep feed queries
fast; indexes cover the hot access paths (username, email, feed ordering,
story expiry, report queues).

## 6. Key flows

### Authentication

1. `POST /api/auth/register` — Zod-validated signup (13+ age check, password
   strength), bcrypt-style hash via Web Crypto (`utils/crypto.ts`), JWT issued.
2. `POST /api/auth/login` — login by **email or username**; sets JWT.
3. Client stores the token in `localStorage` and sends it as a Bearer header
   (`services/api.ts`); the backend also accepts the `alix_token` cookie.
4. `POST /api/auth/forgot-password` → creates a single-use `password_resets`
   row with a 1-hour expiry token → `POST /api/auth/reset-password` consumes it.

### Password reset (dev demo mode)

For local development the raw reset token is returned in the API response so
the flow can be completed without an email transport; in production it should
be delivered by email instead.

### Media

1. `POST /api/media/upload` (multipart) → R2 `put` (prod) or disk write (dev).
2. A `media_assets` row records metadata.
3. `GET /api/media/:type/:subpath/*` streams the asset back (supports
   range requests for video playback).

### Real-time messaging & calls

- REST endpoints manage the persistent records (conversations, messages, call
  sessions); the WebSocket/Durable Object channel carries live events and
  WebRTC offer/answer/ICE signalling.
- `CallRoom` DO tracks participants; `calls.ts` persists history so missed
  calls appear as notifications.

## 7. Conventions

- **Response envelope** — every JSON endpoint returns
  `{ success: boolean, ... }`; errors are `{ success: false, error: string }`
  with an appropriate HTTP status.
- **Pagination** — cursor based (`?cursor=<ISO date>&limit=<n>`), never
  offset based.
- **Validation** — Zod schemas from `@alix/shared` on both sides of the wire.
- **Module system** — all workspaces are ESM (`"type": "module"`), imports
  use explicit `.js`/`.tsx` extensions for NodeNext resolution.
- **Branding** — all colours come from the Electric Nature tokens defined in
  `shared/src/constants.ts` (deep navy `#101B35`, electric blue `#2563EB`,
  emerald `#16C784`, mint `#48E0B0`).

## 8. Testing

`backend/src/scripts/test-e2e.ts` is a self-contained integration suite that
boots the Hono app against the real local SQLite database and exercises the
full member journey (login → feed → post → like/comment → story → reel → DM →
call → search → admin). Run it with:

```bash
cd backend && npx tsx src/scripts/test-e2e.ts
```
