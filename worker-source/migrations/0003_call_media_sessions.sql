CREATE TABLE IF NOT EXISTS call_media_sessions (
  session_id TEXT PRIMARY KEY,
  call_id TEXT NOT NULL REFERENCES calls(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  FOREIGN KEY (call_id, user_id) REFERENCES call_participants(call_id, user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS call_media_sessions_call ON call_media_sessions(call_id, user_id);
