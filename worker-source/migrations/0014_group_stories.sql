ALTER TABLE stories ADD COLUMN group_id TEXT REFERENCES conversations(id);
CREATE INDEX group_stories ON stories(group_id, expires_at) WHERE group_id IS NOT NULL AND deleted_at IS NULL;
