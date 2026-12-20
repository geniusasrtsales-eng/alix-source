-- ---------------------------------------------------------------------------
-- Audio attachments (voice notes, shared audio, chat wallpapers) stored in R2.
-- Only metadata lives in D1; the bytes never do.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS audio_attachments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  bucket TEXT NOT NULL,
  mime_type TEXT,
  size_bytes INTEGER,
  purpose TEXT NOT NULL DEFAULT 'voice',
  conversation_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audio_attachments_user ON audio_attachments(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audio_attachments_conversation ON audio_attachments(conversation_id);
