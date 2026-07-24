-- 0015_platform_settings_media.sql
-- Platform key-value settings + media asset library (Welle 6 Plan 03)

SET search_path TO wirtschaft2, public;

CREATE TABLE IF NOT EXISTS platform_settings (
  key VARCHAR(64) PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed defaults (idempotent)
INSERT INTO platform_settings (key, value) VALUES
  ('maintenanceMode', 'false'::jsonb),
  ('betaSignupActive', 'true'::jsonb),
  ('defaultProducerRadiusKm', '50'::jsonb),
  ('welcomeMessage', '"Willkommen bei WIRtschaft!"'::jsonb)
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS media_assets (
  id BIGSERIAL PRIMARY KEY,
  filename TEXT NOT NULL,
  original_name TEXT,
  mime VARCHAR(64) NOT NULL,
  size_bytes BIGINT NOT NULL,
  storage_path TEXT NOT NULL,
  bucket VARCHAR(64) NOT NULL DEFAULT 'default',
  owner_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_media_assets_bucket ON media_assets(bucket);
CREATE INDEX IF NOT EXISTS idx_media_assets_owner ON media_assets(owner_id);
CREATE INDEX IF NOT EXISTS idx_media_assets_created ON media_assets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_assets_deleted ON media_assets(deleted_at);
