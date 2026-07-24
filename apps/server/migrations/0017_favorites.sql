-- 0017_favorites.sql
-- WIRtschaft 2.0 — Favoriten (Welle 7 Plan 03)
-- User können Groups + Products speichern

SET search_path TO wirtschaft2, public;

CREATE TABLE IF NOT EXISTS favorites (
  id          BIGSERIAL PRIMARY KEY,
  user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type VARCHAR(16) NOT NULL,
  target_id   BIGINT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_favorite_target_type CHECK (target_type IN ('group', 'product'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_favorites_user_target
  ON favorites(user_id, target_type, target_id);

CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_target ON favorites(target_type, target_id);
