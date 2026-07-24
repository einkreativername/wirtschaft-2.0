-- 0019_order_status_history.sql
-- WIRtschaft 2.0 — Order Status History (Welle 7 Plan 04)
-- Erfasst jeden Status-Übergang mit Timestamp + Actor

SET search_path TO wirtschaft2, public;

CREATE TABLE IF NOT EXISTS order_status_history (
  id          BIGSERIAL PRIMARY KEY,
  order_id    BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status      VARCHAR(32) NOT NULL,
  event       VARCHAR(32) NOT NULL,
  actor_id    BIGINT REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id, created_at);
