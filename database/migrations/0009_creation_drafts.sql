-- Create studio drafts: private per-user working copies of unpublished content.
CREATE TABLE IF NOT EXISTS creation_drafts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT,
  payload TEXT NOT NULL,
  thumb_url TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_creation_drafts_user ON creation_drafts(user_id, updated_at DESC);
