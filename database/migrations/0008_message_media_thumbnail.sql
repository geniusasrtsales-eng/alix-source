-- Poster frames for chat media, so video attachments render a real preview
-- instead of an empty grey box while the video loads.
ALTER TABLE messages ADD COLUMN media_thumbnail_url TEXT;
