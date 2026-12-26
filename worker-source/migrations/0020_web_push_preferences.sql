CREATE TABLE IF NOT EXISTS web_push_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  messages INTEGER NOT NULL DEFAULT 1 CHECK (messages IN (0,1)),
  likes INTEGER NOT NULL DEFAULT 1 CHECK (likes IN (0,1)),
  comments INTEGER NOT NULL DEFAULT 1 CHECK (comments IN (0,1)),
  stories INTEGER NOT NULL DEFAULT 1 CHECK (stories IN (0,1)),
  mentions INTEGER NOT NULL DEFAULT 1 CHECK (mentions IN (0,1)),
  follows INTEGER NOT NULL DEFAULT 1 CHECK (follows IN (0,1)),
  communities INTEGER NOT NULL DEFAULT 1 CHECK (communities IN (0,1)),
  announcements INTEGER NOT NULL DEFAULT 1 CHECK (announcements IN (0,1)),
  sound INTEGER NOT NULL DEFAULT 1 CHECK (sound IN (0,1)),
  message_previews INTEGER NOT NULL DEFAULT 0 CHECK (message_previews IN (0,1)),
  updated_at INTEGER NOT NULL
);
