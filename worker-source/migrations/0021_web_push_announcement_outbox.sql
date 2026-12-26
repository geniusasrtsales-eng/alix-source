CREATE TABLE IF NOT EXISTS web_push_announcement_outbox (
  notification_id TEXT PRIMARY KEY REFERENCES notifications(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt INTEGER NOT NULL,
  lease_until INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS web_push_announcement_pending ON web_push_announcement_outbox(next_attempt, lease_until);

CREATE TRIGGER IF NOT EXISTS queue_system_browser_push AFTER INSERT ON notifications
WHEN NEW.type = 'system'
BEGIN
  INSERT OR IGNORE INTO web_push_announcement_outbox(notification_id,user_id,next_attempt,created_at)
  VALUES(NEW.id,NEW.user_id,NEW.created_at,NEW.created_at);
END;
