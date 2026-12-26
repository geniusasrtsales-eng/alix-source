CREATE TABLE support_agents (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  granted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE support_tickets (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL CHECK(priority IN ('normal','high','urgent')),
  contact TEXT NOT NULL CHECK(contact IN ('in_app','email')),
  status TEXT NOT NULL CHECK(status IN ('submitted','open','under_review','awaiting_user','in_progress','resolved','closed')),
  assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  escalated INTEGER NOT NULL DEFAULT 0 CHECK(escalated IN (0,1)),
  version INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_support_owner ON support_tickets(owner_id,updated_at DESC,id DESC);
CREATE INDEX idx_support_assignee ON support_tickets(assignee_id,created_at DESC,id DESC);
CREATE INDEX idx_support_recent ON support_tickets(created_at DESC,id DESC);
CREATE INDEX idx_support_queue ON support_tickets(status,priority,created_at DESC);
CREATE TABLE support_messages (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  author_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK(kind IN ('user','staff','internal')),
  body TEXT NOT NULL,
  file_name TEXT,
  file_type TEXT,
  file_size INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_support_thread ON support_messages(ticket_id,created_at,id);
CREATE INDEX idx_support_latest_reply ON support_messages(ticket_id,kind,created_at DESC,id DESC);
CREATE TABLE support_audit (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_support_audit ON support_audit(ticket_id,created_at DESC,id DESC);
CREATE TABLE support_articles (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
INSERT INTO support_articles VALUES
 ('start','Getting started','Get started with ALIX','Open Settings → Help & Support to replay the tour. Follow people you know, explore your feed, and share your first post.',0),
 ('account','Managing an account','Edit your profile and account','From Settings you can edit your profile, change your password and manage your notification preferences.',0),
 ('feed','Home feed','Find and manage posts in your feed','Switch between For You and Following. Use the menu on a post to save, report or manage it. You can delete your own posts.',0),
 ('stories','Stories and videos','Share a story or video','Tap Create to share a photo or video. Review the audience before posting. Open your own story to see views and reactions.',0),
 ('messages','Messaging and groups','Start a conversation or group','Open Messages, tap New message, and choose a person or start a group. Visit the group details to manage people and notifications.',0),
 ('alerts','Notifications','Choose which alerts you receive','Open Settings → Notifications to set your preferences. On supported devices you can enable browser alerts there.',0),
 ('privacy','Privacy and security','Control who can see your activity','Use Settings → Privacy to review your account visibility. Report content from its menu and manage active sessions from Settings → Security.',0),
 ('recovery','Account recovery','Reset a forgotten password','Select Forgot password on the sign-in page. Check your inbox and spam folder. Never put a password or verification code in a support ticket.',0);
