-- Create Studio: editor metadata for posts and media.
-- All columns are additive and nullable/defaulted so existing rows are untouched.

ALTER TABLE posts ADD COLUMN comments_disabled INTEGER DEFAULT 0;
ALTER TABLE posts ADD COLUMN tagged_user_ids TEXT;

ALTER TABLE post_media ADD COLUMN alt_text TEXT;
