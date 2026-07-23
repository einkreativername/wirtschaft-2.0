-- 0005_municipal_profiles.sql
-- WIRtschaft 2.0 — Municipal-Profile (1:1 zu users, B2G)

SET search_path TO wirtschaft2, public;

CREATE TABLE IF NOT EXISTS municipal_profiles (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  municipality VARCHAR(128) NOT NULL, -- z.B. "Löcknitz"
  municipality_code VARCHAR(16),       -- z.B. Amtlicher Gemeindeschlüssel
  district VARCHAR(128),              -- z.B. "Vorpommern-Greifswald"
  state VARCHAR(64),                  -- z.B. "Mecklenburg-Vorpommern"
  country VARCHAR(2) NOT NULL DEFAULT 'DE',
  -- Contact
  contact_person VARCHAR(128),
  contact_email VARCHAR(255),
  contact_phone VARCHAR(32),
  -- Permissions
  is_verified BOOLEAN NOT NULL DEFAULT false,
  verified_at TIMESTAMPTZ,
  -- Region-Bounds (Postleitzahlen-Bereich oder Geo-Poly)
  service_zip_codes TEXT[],           -- z.B. ["17375", "17376", "17379"]
  service_area_geo JSONB,             -- GeoJSON Polygon
  -- Stats (für Dashboard)
  registered_producers INTEGER NOT NULL DEFAULT 0,
  registered_consumers INTEGER NOT NULL DEFAULT 0,
  monthly_orders INTEGER NOT NULL DEFAULT 0,
  co2_saved_kg REAL NOT NULL DEFAULT 0,
  -- Metadata
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_municipal_profiles_user_id ON municipal_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_municipal_profiles_municipality ON municipal_profiles(municipality);
CREATE INDEX IF NOT EXISTS idx_municipal_profiles_is_verified ON municipal_profiles(is_verified);
