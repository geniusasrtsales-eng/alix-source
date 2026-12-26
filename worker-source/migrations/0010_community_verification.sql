-- Public posts retain circle attribution without reclassifying existing private posts.
ALTER TABLE posts ADD COLUMN public_circle_id TEXT REFERENCES circle_groups(id);
CREATE INDEX idx_posts_public_circle ON posts(public_circle_id, created_at DESC, id DESC);
ALTER TABLE circle_groups ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0,1));
ALTER TABLE conversations ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0,1));
