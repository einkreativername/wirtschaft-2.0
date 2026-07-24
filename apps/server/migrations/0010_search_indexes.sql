-- 0010_search_indexes.sql
-- WIRtschaft 2.0 — Search (Welle 5 Plan 03)
-- pg_trgm-Indizes für Volltext-Suche (Tippfehler-tolerant via similarity)

SET search_path TO wirtschaft2, public;

-- Indizes nur erstellen wenn pg_trgm-Extension aktiv ist (siehe Migration 0001)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
    CREATE INDEX IF NOT EXISTS idx_groups_name_trgm
      ON groups USING gin (lower(name) gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS idx_groups_description_trgm
      ON groups USING gin (lower(description) gin_trgm_ops)
      WHERE description IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_products_name_trgm
      ON products USING gin (lower(name) gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS idx_products_description_trgm
      ON products USING gin (lower(description) gin_trgm_ops)
      WHERE description IS NOT NULL;
  ELSE
    RAISE NOTICE 'pg_trgm extension not available — fulltext search will use ILIKE only';
  END IF;
END $$;
