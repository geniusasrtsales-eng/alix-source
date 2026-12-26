CREATE TABLE IF NOT EXISTS discovery_feedback (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('post', 'reel')),
  content_id TEXT NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0,
  watched_ms INTEGER NOT NULL DEFAULT 0,
  watched_percent INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind, content_id)
);
CREATE INDEX IF NOT EXISTS discovery_feedback_recent_idx ON discovery_feedback(user_id, kind, updated_at DESC);
CREATE INDEX IF NOT EXISTS profile_visits_visitor_rank_idx ON profile_visits(visitor_id, profile_user_id, visited_at);
CREATE INDEX IF NOT EXISTS comments_user_rank_idx ON comments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS reel_comments_user_rank_idx ON reel_comments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS reel_likes_user_rank_idx ON reel_likes(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS saved_reels_user_rank_idx ON saved_reels(user_id, created_at DESC);
ALTER TABLE reel_comments ADD COLUMN parent_id TEXT REFERENCES reel_comments(id) ON DELETE SET NULL;
CREATE TABLE IF NOT EXISTS reel_comment_likes (
  comment_id TEXT NOT NULL REFERENCES reel_comments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (comment_id, user_id)
);
CREATE INDEX IF NOT EXISTS reel_comment_likes_comment_idx ON reel_comment_likes(comment_id, user_id);
