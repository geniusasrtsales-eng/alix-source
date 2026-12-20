-- ---------------------------------------------------------------------------
-- Per-member chat clearing.
-- `cleared_at` hides messages older than the timestamp for that member only;
-- the underlying messages (and the other participant's view) are untouched.
-- ---------------------------------------------------------------------------

ALTER TABLE conversation_members ADD COLUMN cleared_at TEXT;

CREATE INDEX IF NOT EXISTS idx_conversation_members_cleared
  ON conversation_members(conversation_id, user_id, cleared_at);
