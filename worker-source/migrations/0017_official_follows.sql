-- One-time enrollment: stop the batch if either exact official handle is absent.
-- Never grant official status to accounts registered after this migration.
CREATE TABLE official_accounts (
  user_id TEXT NOT NULL PRIMARY KEY REFERENCES users(id) ON DELETE RESTRICT,
  handle TEXT NOT NULL UNIQUE
);
INSERT INTO official_accounts(user_id,handle)
SELECT (SELECT id FROM users WHERE username=handle AND status='active' AND is_private=0),handle
FROM (SELECT 'alix.official' AS handle UNION ALL SELECT 'alphaandomegacollege');

UPDATE users SET is_verified=1 WHERE id IN (SELECT user_id FROM official_accounts);

CREATE TRIGGER protect_official BEFORE UPDATE OF username,is_verified,is_private ON users
WHEN EXISTS(SELECT 1 FROM official_accounts WHERE user_id=OLD.id)
 AND (NEW.username<>OLD.username OR NEW.is_verified<>1 OR NEW.is_private<>0)
BEGIN
  SELECT RAISE(ABORT,'Official account identity is protected');
END;

CREATE INDEX IF NOT EXISTS follows_official_counts ON follows(following_id,follower_id);
INSERT OR IGNORE INTO follows(follower_id,following_id,created_at)
SELECT u.id,o.user_id,unixepoch()*1000 FROM users u CROSS JOIN official_accounts o
WHERE u.id<>o.user_id;
UPDATE users SET following_count=(SELECT count(*) FROM follows WHERE follower_id=users.id);
UPDATE users SET followers_count=(SELECT count(*) FROM follows WHERE following_id=users.id)
WHERE id IN (SELECT user_id FROM official_accounts);

-- Runs once per account in the registration transaction, including future providers.
-- Replaying onboarding does not override later unfollows.
CREATE TRIGGER follow_official AFTER INSERT ON users
BEGIN
  INSERT OR IGNORE INTO follows(follower_id,following_id,created_at)
    SELECT NEW.id,user_id,NEW.created_at FROM official_accounts WHERE user_id<>NEW.id;
  UPDATE users SET following_count=(SELECT count(*) FROM follows WHERE follower_id=NEW.id)
    WHERE id=NEW.id;
  UPDATE users SET followers_count=(SELECT count(*) FROM follows WHERE following_id=users.id)
    WHERE id IN (SELECT user_id FROM official_accounts);
END;
