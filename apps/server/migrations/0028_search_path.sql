-- Frisches Postgres (Railway) setzt search_path nicht auf wirtschaft2.
-- init-db.sql tut das nur im lokalen docker-compose.
-- Normale Rollen dürfen search_path für sich selbst setzen. Fehlt das Recht,
-- bleibt der Pool-Hook in db/client.ts der Fallback und der Start bricht nicht.

DO $$
BEGIN
  EXECUTE 'ALTER ROLE CURRENT_USER SET search_path TO wirtschaft2, public';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'search_path default skipped (insufficient privilege)';
END $$;
