-- 0003_producer_profiles.sql
-- WIRtschaft 2.0 — Producer-Profile (1:1 zu users)

SET search_path TO wirtschaft2, public;

CREATE TABLE IF NOT EXISTS producer_profiles (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  business_name VARCHAR(255) NOT NULL,
  description TEXT,
  address TEXT,
  city VARCHAR(128),
  postal_code VARCHAR(16),
  country VARCHAR(2) NOT NULL DEFAULT 'DE',
  phone VARCHAR(32),
  website TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  verified_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  cover_image TEXT,
  profile_image TEXT,
  -- Tax / Legal
  tax_id VARCHAR(32),
  -- Stats
  product_count INTEGER NOT NULL DEFAULT 0,
  total_sales_cents BIGINT NOT NULL DEFAULT 0,
  rating_avg REAL,
  rating_count INTEGER NOT NULL DEFAULT 0,
  -- Metadata
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_producer_profiles_user_id ON producer_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_producer_profiles_is_verified ON producer_profiles(is_verified);
CREATE INDEX IF NOT EXISTS idx_producer_profiles_geo ON producer_profiles(latitude, longitude) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_producer_profiles_city ON producer_profiles(city) WHERE deleted_at IS NULL;
