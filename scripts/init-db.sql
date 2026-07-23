-- WIRtschaft 2.0 — Postgres Init-Script
-- Läuft beim ersten Start des Containers (docker-entrypoint-initdb.d)
-- Erstellt Extensions + 2.0-Schema

-- UUID-Extension für ID-Generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- Crypto für gen_random_uuid() und pgcrypto-Funktionen
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- Citext für case-insensitive E-Mails
CREATE EXTENSION IF NOT EXISTS "citext";
-- Trigram für Volltext-Suche (kommt in Welle 2 mit geo.searchService)
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 2.0-Schema (ADR-0010: Greenfield ohne 1.0-Schema-Contamination)
CREATE SCHEMA IF NOT EXISTS wirtschaft2 AUTHORIZATION wirtschaft;
ALTER ROLE wirtschaft SET search_path TO wirtschaft2, public;

-- Set search_path auf Schema-Ebene
ALTER DATABASE wirtschaft_dev SET search_path TO wirtschaft2, public;
