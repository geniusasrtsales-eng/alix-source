-- Count one view per signed-in account, matching the existing reel history.
CREATE TABLE IF NOT EXISTS post_views (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  viewed_at INTEGER NOT NULL,
  PRIMARY KEY (post_id, user_id)
);
CREATE INDEX IF NOT EXISTS post_views_user_idx ON post_views(user_id, viewed_at);

-- Preserve any previously recorded totals while recovering existing history.
UPDATE reels
SET view_count = MAX(COALESCE(view_count, 0), (SELECT COUNT(*) FROM reel_views WHERE reel_id = reels.id))
WHERE COALESCE(view_count, 0) < (SELECT COUNT(*) FROM reel_views WHERE reel_id = reels.id);
