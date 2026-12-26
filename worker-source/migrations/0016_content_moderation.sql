-- reports already enforces (reporter_id,target_type,target_id) uniqueness.
CREATE INDEX IF NOT EXISTS reports_content ON reports(target_type,target_id,status);
CREATE INDEX IF NOT EXISTS reports_recent ON reports(reporter_id,created_at);

CREATE TABLE moderation_cases (
  kind TEXT NOT NULL CHECK(kind IN ('post','reel')),
  target_id TEXT NOT NULL,
  creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  state TEXT NOT NULL CHECK(state IN ('PUBLISHED','UNDER_REVIEW','RESTORED','REMOVED')),
  flagged_at INTEGER,
  updated_at INTEGER NOT NULL,
  revision TEXT NOT NULL UNIQUE,
  reason TEXT,
  PRIMARY KEY(kind,target_id)
);
CREATE INDEX moderation_queue ON moderation_cases(state,updated_at DESC);
CREATE TABLE moderation_decisions (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  target_id TEXT NOT NULL,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  state TEXT NOT NULL,
  reason TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY(kind,target_id) REFERENCES moderation_cases(kind,target_id) ON DELETE CASCADE
);
CREATE INDEX moderation_history ON moderation_decisions(kind,target_id,created_at);

CREATE VIEW moderation_content AS
  SELECT 'post' kind,id,user_id,caption,like_count,comment_count,
    (SELECT count(*) FROM post_views WHERE post_id=posts.id) view_count,deleted_at
  FROM posts
  UNION ALL
  SELECT 'reel',id,user_id,caption,like_count,comment_count,view_count,deleted_at FROM reels;

CREATE VIEW moderation_media AS
  SELECT 'post' kind,post_id target_id,media_id,position FROM post_media
  UNION ALL SELECT 'reel',id,media_id,0 FROM reels;

-- Legacy feedback had no review decision. Preserve reports and queue them.
INSERT INTO moderation_cases(kind,target_id,creator_id,state,flagged_at,updated_at,revision)
SELECT r.target_type,r.target_id,c.user_id,
  CASE WHEN count(*)>=4 THEN 'UNDER_REVIEW' ELSE 'PUBLISHED' END,
  CASE WHEN count(*)>=4 THEN max(r.created_at) END,max(r.created_at),lower(hex(randomblob(16)))
FROM reports r JOIN moderation_content c ON c.kind=r.target_type AND c.id=r.target_id
JOIN users u ON u.id=r.reporter_id AND u.status='active'
WHERE r.status='open' AND c.deleted_at IS NULL AND c.user_id<>r.reporter_id
GROUP BY r.target_type,r.target_id;
