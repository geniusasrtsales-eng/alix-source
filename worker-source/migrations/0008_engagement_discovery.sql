CREATE TABLE IF NOT EXISTS story_likes (
  story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (story_id, user_id)
);
CREATE INDEX IF NOT EXISTS story_likes_user ON story_likes(user_id);
CREATE TABLE IF NOT EXISTS feed_deliveries (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('post','reel')),
  content_id TEXT NOT NULL,
  delivered_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind, content_id, delivered_at)
);
CREATE INDEX IF NOT EXISTS feed_deliveries_recent ON feed_deliveries(user_id, kind, delivered_at);
CREATE INDEX IF NOT EXISTS feed_deliveries_exposure ON feed_deliveries(kind, content_id, delivered_at);
CREATE INDEX IF NOT EXISTS discovery_feedback_audience ON discovery_feedback(kind, content_id, updated_at);
