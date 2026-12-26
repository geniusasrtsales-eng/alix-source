CREATE TABLE IF NOT EXISTS admin_email_failures (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  reason TEXT NOT NULL,
  attempted_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_email_failures_recent_idx
  ON admin_email_failures (attempted_at DESC, id DESC);
