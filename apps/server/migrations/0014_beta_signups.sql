-- 0014_beta_signups.sql
-- WIRtschaft 2.0 — Beta-Signup leads (Welle 6 Plan 03/04)

SET search_path TO wirtschaft2, public;

CREATE TABLE IF NOT EXISTS beta_signups (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  name VARCHAR(128),
  role_interest VARCHAR(32) NOT NULL DEFAULT 'CONSUMER',
  message TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_beta_status CHECK (status IN ('PENDING', 'CONTACTED', 'CONVERTED', 'REJECTED')),
  CONSTRAINT chk_beta_role CHECK (role_interest IN ('CONSUMER', 'PRODUCER', 'MUNICIPAL'))
);

CREATE INDEX IF NOT EXISTS idx_beta_signups_email ON beta_signups(email);
CREATE INDEX IF NOT EXISTS idx_beta_signups_status ON beta_signups(status);
CREATE INDEX IF NOT EXISTS idx_beta_signups_created_at ON beta_signups(created_at DESC);
