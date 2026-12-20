-- ============================================================================
-- ALIX Platform — Migration 0002
-- Real-time messaging, delivery receipts, presence, feed personalisation,
-- notification events and Web Push subscriptions.
--
-- All statements are additive and safe to re-run where SQLite allows it.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Messaging upgrades
-- ---------------------------------------------------------------------------

ALTER TABLE conversations ADD COLUMN created_by TEXT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE conversations ADD COLUMN last_message_at TEXT;

ALTER TABLE messages ADD COLUMN client_id TEXT;
ALTER TABLE messages ADD COLUMN edited_at TEXT;
ALTER TABLE messages ADD COLUMN deleted_at TEXT;
ALTER TABLE messages ADD COLUMN shared_profile_id TEXT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE messages ADD COLUMN media_duration_ms INTEGER;
ALTER TABLE messages ADD COLUMN media_mime_type TEXT;
ALTER TABLE messages ADD COLUMN media_size_bytes INTEGER;

-- Idempotent sends: the same client id can only create one message per thread.
CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_client_id
  ON messages(conversation_id, client_id)
  WHERE client_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_messages_realtime
  ON messages(conversation_id, created_at DESC, id DESC);

-- Per-recipient delivery/read state. Absence of read_at means unread.
CREATE TABLE IF NOT EXISTS message_receipts (
  message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delivered_at TEXT,
  read_at TEXT,
  PRIMARY KEY (message_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_message_receipts_user
  ON message_receipts(user_id, read_at);

CREATE INDEX IF NOT EXISTS idx_message_reactions_message
  ON message_reactions(message_id);

-- ---------------------------------------------------------------------------
-- 2. Engagement & personalisation
-- ---------------------------------------------------------------------------

-- Explicit "not interested" / hidden posts, honoured by every feed query.
CREATE TABLE IF NOT EXISTS hidden_posts (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  reason TEXT NOT NULL DEFAULT 'not_interested',
  created_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, post_id)
);

-- Every signal used by the preference engine (positive and negative).
CREATE TABLE IF NOT EXISTS user_interactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id TEXT REFERENCES posts(id) ON DELETE CASCADE,
  creator_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  interaction_type TEXT NOT NULL,
  weight REAL NOT NULL DEFAULT 1,
  category TEXT NOT NULL DEFAULT 'general',
  format TEXT NOT NULL DEFAULT 'image',
  duration_ms INTEGER,
  metadata_json TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_user_interactions_user_time
  ON user_interactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_interactions_user_creator
  ON user_interactions(user_id, creator_id);
CREATE INDEX IF NOT EXISTS idx_user_interactions_user_category
  ON user_interactions(user_id, category);

-- Durable, per-user learned profile. KV holds a hot snapshot of this row.
CREATE TABLE IF NOT EXISTS user_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  interests_json TEXT NOT NULL DEFAULT '{}',
  creators_json TEXT NOT NULL DEFAULT '{}',
  formats_json TEXT NOT NULL DEFAULT '{}',
  negative_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Impressions let the feed avoid repeating posts too frequently.
CREATE TABLE IF NOT EXISTS post_impressions (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  creator_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  surface TEXT NOT NULL DEFAULT 'home',
  dwell_ms INTEGER NOT NULL DEFAULT 0,
  skipped INTEGER NOT NULL DEFAULT 0,
  seen_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, post_id, surface)
);

CREATE INDEX IF NOT EXISTS idx_post_impressions_recent
  ON post_impressions(user_id, seen_at DESC);

CREATE TABLE IF NOT EXISTS feed_cache_metadata (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  feed_mode TEXT NOT NULL DEFAULT 'personalized',
  signature TEXT NOT NULL,
  cached_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  PRIMARY KEY (user_id, feed_mode)
);

-- ---------------------------------------------------------------------------
-- 3. Presence, events and push
-- ---------------------------------------------------------------------------

-- Per-conversation typing cursors (lightweight observers / online-staleness).
CREATE TABLE IF NOT EXISTS conversation_typing (
  conversation_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  typing INTEGER NOT NULL DEFAULT 0,
  typing_until TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (conversation_id, user_id),
  FOREIGN KEY (conversation_id, user_id) REFERENCES conversation_members(conversation_id, user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_conversation_typing_user ON conversation_typing(user_id, typing_until);

-- ============================================================================
-- Conversation chat personalization (theme, wallpaper, appearance)
-- ============================================================================

CREATE TABLE IF NOT EXISTS conversation_preferences (
  conversation_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  theme_id TEXT NOT NULL DEFAULT 'custom',
  palette TEXT NOT NULL DEFAULT '{}',
  paletteCustom TEXT,
  wallpaper_id TEXT,
  wallpaper_type TEXT NOT NULL DEFAULT 'none',
  wallpaper_url TEXT,
  wallpaper_blur INTEGER NOT NULL DEFAULT 0,
  wallpaper_brightness REAL NOT NULL DEFAULT 1,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (conversation_id, user_id),
  FOREIGN KEY (conversation_id, user_id) REFERENCES conversation_members(conversation_id, user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_conversation_preferences_conversation ON conversation_preferences(conversation_id, user_id);

CREATE TABLE IF NOT EXISTS user_presence (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'offline' CHECK (status IN ('online', 'offline')),
  last_seen_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Users watching another user's presence (conversation contacts).
CREATE TABLE IF NOT EXISTS presence_subscriptions (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  watcher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, watcher_id)
);

-- Durable event log for reconnection sync / notification fan-out. Private:
-- never exposed through public KV keys.
CREATE TABLE IF NOT EXISTS notification_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  dedupe_key TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivered', 'read')),
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  delivered_at TEXT,
  UNIQUE (user_id, dedupe_key)
);

CREATE INDEX IF NOT EXISTS idx_notification_events_user
  ON notification_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notification_events_pending
  ON notification_events(user_id, status, created_at);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  last_used_at TEXT,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user
  ON push_subscriptions(user_id, revoked_at);

-- ============================================================================
-- Conversation chat personalization (theme, wallpaper, appearance)
-- ============================================================================

CREATE TABLE IF NOT EXISTS conversation_preferences (
  conversation_id TEXT NOT NULL REFERENCES conversation_members(conversation_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES conversation_members(user_id) ON DELETE CASCADE,
  theme_id TEXT NOT NULL DEFAULT 'custom',
  palette TEXT NOT NULL DEFAULT '{}',
  paletteCustom TEXT,
  wallpaper_id TEXT,
  wallpaper_type TEXT NOT NULL DEFAULT 'none',
  wallpaper_url TEXT,
  wallpaper_blur INTEGER NOT NULL DEFAULT 0,
  wallpaper_brightness REAL NOT NULL DEFAULT 1,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (conversation_id, user_id),
  UNIQUE (conversation_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_conversation_preferences_conversation
  ON conversation_preferences(conversation_id, user_id);
