-- Existing conversation creators remain owners. Admin status ends with membership.
ALTER TABLE conversations ADD COLUMN description TEXT NOT NULL DEFAULT '';
ALTER TABLE conversations ADD COLUMN group_policy TEXT NOT NULL DEFAULT '{}';
ALTER TABLE conversations ADD COLUMN join_token TEXT;
ALTER TABLE conversation_participants ADD COLUMN group_admin INTEGER NOT NULL DEFAULT 0 CHECK(group_admin IN (0,1));
CREATE UNIQUE INDEX group_link ON conversations(join_token) WHERE join_token IS NOT NULL;
CREATE TABLE group_requests (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invited_by TEXT REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (conversation_id,user_id)
);
CREATE INDEX user_group_invitations ON group_requests(user_id,created_at);
CREATE TABLE group_pins (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  message_id TEXT PRIMARY KEY REFERENCES messages(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);
CREATE INDEX group_pin_time ON group_pins(conversation_id,created_at);
CREATE INDEX inbox_membership ON conversation_participants(user_id,conversation_id);
CREATE INDEX conversation_latest ON messages(conversation_id,created_at DESC,id DESC) WHERE deleted_at IS NULL;
ALTER TABLE messages ADD COLUMN announcement INTEGER NOT NULL DEFAULT 0;
ALTER TABLE circle_groups ADD COLUMN hide_members INTEGER NOT NULL DEFAULT 0;
ALTER TABLE circle_groups ADD COLUMN owner_posts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE circle_groups ADD COLUMN discussion INTEGER NOT NULL DEFAULT 1;
ALTER TABLE circle_members ADD COLUMN muted INTEGER NOT NULL DEFAULT 0;
ALTER TABLE circle_members ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE stories ADD COLUMN circle_id TEXT REFERENCES circle_groups(id);
CREATE INDEX circle_stories ON stories(circle_id,expires_at);
CREATE INDEX circle_directory ON circle_members(user_id,sort_order,circle_id);
CREATE INDEX circle_timeline ON posts(circle_id,created_at DESC,id DESC) WHERE deleted_at IS NULL;
CREATE INDEX circle_invites_by_user ON circle_invitations(invitee_id,status,created_at);
