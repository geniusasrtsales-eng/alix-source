-- ============================================================================
-- ALIX Platform — Migration 0003
-- Conversation-member state that the realtime messaging layer reads and
-- resets (per-user mute flag and a cached unread counter).
--
-- Kept separate from 0002 because 0002 may already be recorded as applied on
-- existing databases; migrations only run once per filename.
-- ============================================================================

ALTER TABLE conversation_members ADD COLUMN is_muted INTEGER NOT NULL DEFAULT 0;
ALTER TABLE conversation_members ADD COLUMN unread_count INTEGER NOT NULL DEFAULT 0;
