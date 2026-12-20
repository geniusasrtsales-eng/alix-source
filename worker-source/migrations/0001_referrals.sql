-- Referral programme: one code per account, one attribution per new account.

ALTER TABLE users ADD COLUMN referral_code TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS users_referral_code_uq ON users (referral_code);

CREATE TABLE IF NOT EXISTS referrals (
  id TEXT PRIMARY KEY,
  referrer_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  referred_id TEXT NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS referrals_referrer_idx ON referrals (referrer_id, created_at);
