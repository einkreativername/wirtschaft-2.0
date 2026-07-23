-- 0004_consumer_profiles.sql
-- WIRtschaft 2.0 — Consumer-Profile (1:1 zu users)

SET search_path TO wirtschaft2, public;

CREATE TABLE IF NOT EXISTS consumer_profiles (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  display_name VARCHAR(64),
  -- Default-Such-Parameter
  default_latitude DOUBLE PRECISION,
  default_longitude DOUBLE PRECISION,
  default_radius_km INTEGER NOT NULL DEFAULT 50,
  default_city VARCHAR(128),
  -- Notification-Preferences
  notify_orders BOOLEAN NOT NULL DEFAULT true,
  notify_pickup_reminders BOOLEAN NOT NULL DEFAULT true,
  notify_producer_messages BOOLEAN NOT NULL DEFAULT true,
  notify_marketing BOOLEAN NOT NULL DEFAULT false,
  notify_via_push BOOLEAN NOT NULL DEFAULT true,
  notify_via_email BOOLEAN NOT NULL DEFAULT true,
  -- Privacy
  profile_public BOOLEAN NOT NULL DEFAULT true,
  show_order_history BOOLEAN NOT NULL DEFAULT true,
  -- Stats
  total_orders INTEGER NOT NULL DEFAULT 0,
  total_spent_cents BIGINT NOT NULL DEFAULT 0,
  -- Metadata
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_consumer_profiles_user_id ON consumer_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_consumer_profiles_geo ON consumer_profiles(default_latitude, default_longitude) WHERE deleted_at IS NULL;
