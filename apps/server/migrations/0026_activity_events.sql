-- Welle 11 #11-9: Producer-Group-Activity-Feed
-- Migration: 0026_activity_events.sql

CREATE TABLE IF NOT EXISTS wirtschaft2.activity_events (
  id BIGSERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL REFERENCES wirtschaft2.groups(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  dedupe_key VARCHAR(100),
  visibility VARCHAR(20) NOT NULL DEFAULT 'PUBLIC',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_group_created
  ON wirtschaft2.activity_events (group_id, created_at DESC);

-- Dedupe: gleiche (group, type, dedupeKey) → nur 1 Eintrag
CREATE UNIQUE INDEX IF NOT EXISTS idx_activity_dedupe
  ON wirtschaft2.activity_events (group_id, type, dedupe_key)
  WHERE dedupe_key IS NOT NULL;
