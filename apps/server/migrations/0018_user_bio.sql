-- 0018_user_bio.sql
-- WIRtschaft 2.0 — User bio field (Welle 7 Plan 01)
SET search_path TO wirtschaft2, public;

ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
