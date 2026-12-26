CREATE TABLE web_push_subscriptions (
  endpoint TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX web_push_user_idx ON web_push_subscriptions(user_id, updated_at DESC);
CREATE INDEX web_push_session_idx ON web_push_subscriptions(session_id);
CREATE INDEX calls_ringing_expiration_idx ON calls(created_at) WHERE status = 'ringing';
