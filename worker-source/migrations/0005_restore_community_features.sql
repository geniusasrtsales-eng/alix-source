CREATE TABLE IF NOT EXISTS post_collaborators (
  post_id text NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending',
  invited_by text REFERENCES users(id) ON DELETE SET NULL,
  created_at integer NOT NULL,
  responded_at integer,
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS profile_customizations (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  accent text NOT NULL DEFAULT '',
  theme text NOT NULL DEFAULT 'default',
  layout text NOT NULL DEFAULT 'grid',
  favourite_song text NOT NULL DEFAULT '',
  links text NOT NULL DEFAULT '[]',
  badges text NOT NULL DEFAULT '[]',
  updated_at integer NOT NULL
);

CREATE TABLE IF NOT EXISTS profile_featured_posts (
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id text NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  created_at integer NOT NULL,
  PRIMARY KEY (user_id, post_id)
);

CREATE TABLE IF NOT EXISTS user_notes (
  id text PRIMARY KEY NOT NULL,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL,
  music_title text,
  audience text NOT NULL DEFAULT 'followers',
  created_at integer NOT NULL,
  expires_at integer NOT NULL,
  deleted_at integer
);

CREATE TABLE IF NOT EXISTS saved_collections (
  id text PRIMARY KEY NOT NULL,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  cover_media_id text REFERENCES media(id) ON DELETE SET NULL,
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_collection_posts (
  collection_id text NOT NULL REFERENCES saved_collections(id) ON DELETE CASCADE,
  post_id text NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at integer NOT NULL,
  PRIMARY KEY (collection_id, post_id)
);

CREATE TABLE IF NOT EXISTS questions (
  id text PRIMARY KEY NOT NULL,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prompt text NOT NULL,
  allow_anonymous integer NOT NULL DEFAULT 1,
  is_open integer NOT NULL DEFAULT 1,
  created_at integer NOT NULL,
  expires_at integer,
  deleted_at integer
);

CREATE TABLE IF NOT EXISTS question_responses (
  id text PRIMARY KEY NOT NULL,
  question_id text NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  user_id text REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL,
  is_anonymous integer NOT NULL DEFAULT 0,
  is_shared integer NOT NULL DEFAULT 0,
  created_at integer NOT NULL,
  deleted_at integer
);

CREATE TABLE IF NOT EXISTS memories_preferences (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  enabled integer NOT NULL DEFAULT 1,
  hidden_dates text NOT NULL DEFAULT '[]',
  updated_at integer NOT NULL
);

CREATE TABLE IF NOT EXISTS wrapped_shares (
  token text PRIMARY KEY NOT NULL,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year integer NOT NULL,
  created_at integer NOT NULL
);

CREATE TABLE IF NOT EXISTS profile_visits (
  id text PRIMARY KEY NOT NULL,
  profile_user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  visitor_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  visited_at integer NOT NULL
);

CREATE TABLE IF NOT EXISTS profile_visitor_settings (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  enabled integer NOT NULL DEFAULT 1,
  hidden integer NOT NULL DEFAULT 0,
  updated_at integer NOT NULL
);

CREATE INDEX IF NOT EXISTS post_collaborators_user_idx ON post_collaborators(user_id, status, created_at);

CREATE INDEX IF NOT EXISTS profile_featured_user_idx ON profile_featured_posts(user_id, position);

CREATE INDEX IF NOT EXISTS user_notes_user_idx ON user_notes(user_id, created_at);

CREATE INDEX IF NOT EXISTS user_notes_expiry_idx ON user_notes(expires_at);

CREATE UNIQUE INDEX IF NOT EXISTS saved_collections_name_uq ON saved_collections(user_id, name);

CREATE INDEX IF NOT EXISTS saved_collection_posts_post_idx ON saved_collection_posts(post_id);

CREATE INDEX IF NOT EXISTS questions_user_idx ON questions(user_id, created_at);

CREATE INDEX IF NOT EXISTS question_responses_question_idx ON question_responses(question_id, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS wrapped_shares_user_year_uq ON wrapped_shares(user_id, year);

CREATE INDEX IF NOT EXISTS profile_visits_profile_idx ON profile_visits(profile_user_id, visited_at);

CREATE INDEX IF NOT EXISTS profile_visits_lookup_idx ON profile_visits(profile_user_id, visitor_id, visited_at);
