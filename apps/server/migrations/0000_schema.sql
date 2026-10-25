-- Frische Datenbanken (Railway, CI) haben kein docker-entrypoint-initdb.d.
-- 0006/0007 legen gin_trgm_ops-Indizes an und brauchen die Extension vorher.

CREATE SCHEMA IF NOT EXISTS wirtschaft2;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

SET search_path TO wirtschaft2, public;
