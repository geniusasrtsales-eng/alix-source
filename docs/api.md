# ALIX API Reference

Base URL (local dev): `http://localhost:8787`
All endpoints are prefixed with `/api`.

## Conventions

- **Auth** — send `Authorization: Bearer <token>` (or the `alix_token` cookie).
  Endpoints marked 🔒 require it; 🔓-✔ are public with optional auth.
- **Response envelope** — success: `{ "success": true, ... }`;
  failure: `{ "success": false, "error": "message" }` with a 4xx/5xx status.
- **Pagination** — cursor based: `?cursor=<ISO timestamp>&limit=<n>`.
  Responses include `nextCursor` when more data exists.
- **Validation** — request bodies are validated with the Zod schemas in
  `shared/src/schemas.ts`; the first validation error is returned as a 400.

## Platform

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | — | Platform info (name, version, status) |
| GET | `/api/health` | — | Health probe |
| WS | `/ws?room=<id>&userId=<id>` | — | Real-time chat / WebRTC signalling (local dev) |

## Auth — `/api/auth`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | — | Create account (`RegisterSchema`). Returns user + token |
| POST | `/login` | — | Login by email **or** username (`LoginSchema`) |
| GET | `/me` | 🔒 | Current user profile |
| POST | `/logout` | 🔒 | Invalidate session |
| POST | `/forgot-password` | — | Issue reset token (`ForgotPasswordSchema`) |
| POST | `/reset-password` | — | Consume token, set new password (`ResetPasswordSchema`) |

## Users — `/api/users`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/:username` | 🔓-✔ | Public profile with counts |
| PATCH | `/me` | 🔒 | Update profile (`UpdateProfileSchema`) |
| GET | `/:username/followers` | 🔓-✔ | Follower list |
| GET | `/:username/following` | 🔓-✔ | Following list |
| GET | `/suggestions/list` | 🔒 | "Suggested for you" accounts |

## Social graph — `/api`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/follow/:userId` | 🔒 | Follow (or send request for private accounts) |
| DELETE | `/follow/:userId` | 🔒 | Unfollow |
| POST | `/follow-requests/:userId/approve` | 🔒 | Approve pending request |
| POST | `/follow-requests/:userId/reject` | 🔒 | Reject pending request |
| POST | `/users/:userId/block` | 🔒 | Block a user |
| POST | `/users/:userId/mute` | 🔒 | Mute a user (hide from feed, keep follow) |

## Posts — `/api/posts`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/feed` | 🔓-✔ | Home feed (cursor paginated, filters blocked/muted) |
| POST | `/` | 🔒 | Create post (`CreatePostSchema`, 1–10 media items) |
| GET | `/:postId` | 🔓-✔ | Single post with media and counts |
| DELETE | `/:postId` | 🔒 | Soft-delete own post |
| POST | `/:postId/like` | 🔒 | Like |
| DELETE | `/:postId/like` | 🔒 | Unlike |
| GET | `/:postId/comments` | 🔓-✔ | Comments (supports threads) |
| POST | `/:postId/comments` | 🔒 | Add comment (`CreateCommentSchema`) |
| POST | `/:postId/save` | 🔒 | Save / unsave post |
| GET | `/collection/saved` | 🔒 | Own saved posts |

## Stories — `/api/stories`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | 🔓-✔ | Active stories grouped by user (24 h window) |
| POST | `/` | 🔒 | Create story (`CreateStorySchema`; auto-expires in 24 h) |
| POST | `/:storyId/view` | 🔒 | Mark story as viewed |
| POST | `/:storyId/react` | 🔒 | React to a story |
| DELETE | `/:storyId` | 🔒 | Delete own story |

## Reels — `/api/reels`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | 🔓-✔ | Vertical short-video feed |
| POST | `/` | 🔒 | Publish reel (`CreateReelSchema`) |
| POST | `/:reelId/like` | 🔒 | Like |
| POST | `/:reelId/save` | 🔒 | Save / unsave |
| GET | `/:reelId/comments` | 🔓-✔ | Reel comments |
| POST | `/:reelId/comments` | 🔒 | Add reel comment |

## Conversations — `/api/conversations`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | 🔒 | Conversation list with last message + unread count |
| POST | `/` | 🔒 | Start/find a conversation (`SendMessageSchema`) |
| GET | `/:id/messages` | 🔒 | Message history (paginated) |
| POST | `/:id/messages` | 🔒 | Send message (`SendMessageSchema`) |
| POST | `/:id/read` | 🔒 | Mark conversation as read |

## Calls — `/api/calls`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/` | 🔒 | Initiate voice/video call (`CreateCallSchema`) |
| GET | `/:id` | 🔒 | Call state and participants |
| POST | `/:id/join` | 🔒 | Join call (WebRTC via Durable Object / WS) |
| POST | `/:id/leave` | 🔒 | Leave call |
| POST | `/:id/end` | 🔒 | End call for all participants |

## Notifications — `/api/notifications`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | 🔒 | Notification feed (paginated) |
| GET | `/unread-count` | 🔒 | Unread badge count |
| PATCH | `/:id/read` | 🔒 | Mark one as read |
| POST | `/read-all` | 🔒 | Mark all as read |

## Search & Explore — `/api/search`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/?q=<query>` | 🔓-✔ | Search users, posts, hashtags |
| GET | `/explore` | 🔓-✔ | Discovery feed (trending) |

## Audio — `/api/audio`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | 🔓-✔ | Licensed audio track library |
| GET | `/:id` | 🔓-✔ | Single track |

## Media — `/api/media`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/upload` | 🔒 | Multipart upload (image ≤ 15 MB, video ≤ 100 MB). R2 in production, local disk in dev |
| GET | `/:type/:subpath/*` | 🔓-✔ | Serve/stream asset (range requests supported) |

## Moderation — `/api/moderation`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/reports` | 🔒 | File a report (`CreateReportSchema`) |
| GET | `/reports` | 🔒 | Report queue (moderator/admin) |
| POST | `/reports/:id/resolve` | 🔒 | Resolve report with action |
| GET | `/audit-logs` | 🔒 | Moderation audit trail (moderator/admin) |

## Admin — `/api/admin`

All admin routes require the `admin` or `moderator` role.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/stats` | 🔒 | Platform metrics (users, posts, engagement) |
| GET | `/users` | 🔒 | User management list |
| PATCH | `/users/:id/verify` | 🔒 | Grant/revoke verification |
| PATCH | `/users/:id/status` | 🔒 | Activate/suspend account |
| GET | `/settings` | 🔒 | Application settings |
| PATCH | `/settings` | 🔒 | Update application settings |

## Validation schemas (shared)

The exact request bodies are defined in `shared/src/schemas.ts`:

- `RegisterSchema` — full name, username, email, password (8+, 1 uppercase,
  1 number), date of birth (13+), terms acceptance.
- `LoginSchema` — `login` (email or username) + password.
- `ForgotPasswordSchema` / `ResetPasswordSchema` — email; token + password.
- `UpdateProfileSchema` — full name, username, bio (≤ 300), website, location,
  avatar URL, privacy flag.
- `CreatePostSchema` — caption (≤ 2200), location, visibility
  (`public|followers|private`), 1–10 media items, tags, hashtags.
- `CreateStorySchema` — media URL, media type (`image|video|text`), caption,
  text content, background colour, stickers JSON, audio track.
- `CreateReelSchema` — video URL, thumbnail URL, caption, audio track, hashtags.
- `CreateCommentSchema` — content (≤ 1000), optional parent id (threads).
- `SendMessageSchema` — conversation/recipient, content (≤ 5000), content
  type, media, reply, shared post.
- `CreateCallSchema` — conversation, participants, call type
  (`voice|video`), group flag.
- `CreateReportSchema` — target type, target id, reason, details.
- `UpdateSettingsSchema` — theme, notification toggles, tagging scope,
  activity status, language.

## Demo accounts (seeded)

Seeded accounts share the placeholder password hash `pbkdf2$10000$c2VlZFNhbHQxMjM0NQ==$…`
which the login code accepts for any of the demo passwords `Alix2026!`,
`admin123` or `password123` (development convenience fallback in
`backend/src/utils/crypto.ts`).

| Account | Email | Demo password | Role |
|---|---|---|---|
| Demo member | `demo@alix.social` | `Alix2026!` | user |
| Platform admin | `admin@alix.social` | `admin123` | admin |
