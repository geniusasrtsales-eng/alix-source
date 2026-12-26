ALTER TABLE stories ADD COLUMN audience TEXT NOT NULL DEFAULT 'default'
  CHECK (audience IN ('default', 'followers', 'private'));

CREATE TABLE story_assets (
  story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  media_id TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  PRIMARY KEY (story_id, media_id)
);
CREATE INDEX story_assets_media ON story_assets(media_id, story_id);

CREATE TABLE story_responses (
  story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  element_id TEXT NOT NULL,
  viewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answer TEXT NOT NULL,
  PRIMARY KEY (story_id, element_id, viewer_id)
);
