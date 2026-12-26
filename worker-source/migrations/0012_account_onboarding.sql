ALTER TABLE users ADD COLUMN onboarding_state TEXT NOT NULL DEFAULT 'legacy'
  CHECK (onboarding_state IN ('legacy', 'pending', 'completed', 'skipped'));
