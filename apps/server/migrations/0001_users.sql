-- 0001_users.sql
-- WIRtschaft 2.0 — Users-Tabelle (Welle 1)
-- ADR-0010: Greenfield ohne 1.0-Schema-Contamination

SET search_path TO wirtschaft2, public;

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT,
  first_name VARCHAR(64),
  last_name VARCHAR(64),
  role VARCHAR(32) NOT NULL DEFAULT 'CONSUMER',
  email_verified BOOLEAN NOT NULL DEFAULT false,
  email_verified_at TIMESTAMPTZ,
  image TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  onboarded BOOLEAN NOT NULL DEFAULT false,
  last_login_at TIMESTAMPTZ,
  wants_ai_features BOOLEAN NOT NULL DEFAULT false,
  ai_channel VARCHAR(16),
  language VARCHAR(8) NOT NULL DEFAULT 'de',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_deleted_at ON users(deleted_at);
CREATE INDEX IF NOT EXISTS idx_users_language ON users(language);
