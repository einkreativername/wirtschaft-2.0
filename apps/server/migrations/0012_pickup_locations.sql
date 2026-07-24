-- 0012_pickup_locations.sql
-- WIRtschaft 2.0 — Pickup-Locations + Slots (Welle 5 Plan 06)
-- Group-scoped Abholstandorte mit Zeit-Slots

SET search_path TO wirtschaft2, public;

-- ─── Pickup-Locations ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pickup_locations (
  id BIGSERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  name VARCHAR(128) NOT NULL,
  address_street VARCHAR(255) NOT NULL,
  address_city VARCHAR(128) NOT NULL,
  address_zip VARCHAR(16) NOT NULL,
  latitude DECIMAL(9,6) NOT NULL,
  longitude DECIMAL(9,6) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pickup_locations_group_id ON pickup_locations(group_id);
CREATE INDEX IF NOT EXISTS idx_pickup_locations_active ON pickup_locations(group_id, is_active);

-- ─── Pickup-Slots ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pickup_slots (
  id BIGSERIAL PRIMARY KEY,
  pickup_location_id BIGINT NOT NULL REFERENCES pickup_locations(id) ON DELETE CASCADE,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 10,
  reserved_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_slot_times CHECK (ends_at > starts_at),
  CONSTRAINT chk_slot_capacity CHECK (capacity > 0),
  CONSTRAINT chk_slot_reserved CHECK (reserved_count >= 0 AND reserved_count <= capacity)
);

CREATE INDEX IF NOT EXISTS idx_pickup_slots_location_id ON pickup_slots(pickup_location_id);
CREATE INDEX IF NOT EXISTS idx_pickup_slots_starts_at ON pickup_slots(starts_at);

-- ─── Trigger: updated_at auto-update ─────────────────────────────
CREATE OR REPLACE FUNCTION update_pickup_location_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pickup_location_updated_at ON pickup_locations;
CREATE TRIGGER trg_pickup_location_updated_at
  BEFORE UPDATE ON pickup_locations
  FOR EACH ROW
  EXECUTE FUNCTION update_pickup_location_updated_at();
