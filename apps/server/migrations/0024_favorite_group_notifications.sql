-- Welle 11 #11-7: Favorites-Notifications — User-Setting + dedizierte Rate-Limit-Index
-- Migration: 0024_favorite_group_notifications.sql

ALTER TABLE wirtschaft2.users
  ADD COLUMN IF NOT EXISTS notify_on_favorite_group_new_product BOOLEAN NOT NULL DEFAULT TRUE;

-- Rate-Limit-Lookup: "gab es in den letzten 24h schon eine favorite_group_new_product
-- Notification für user X zu group Y?" — Index auf (user_id, type, created_at DESC)
-- da notifications eine generische Tabelle ist, indizieren wir die wichtigen Spalten.
CREATE INDEX IF NOT EXISTS idx_notifications_user_type_created
  ON wirtschaft2.notifications (user_id, type, created_at DESC);
