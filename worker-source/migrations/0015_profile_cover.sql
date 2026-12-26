ALTER TABLE user_profiles ADD COLUMN cover_media_id TEXT REFERENCES media(id) ON DELETE SET NULL;
