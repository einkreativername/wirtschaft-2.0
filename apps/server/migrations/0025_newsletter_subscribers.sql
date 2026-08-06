-- Welle 11 #11-5: Newsletter-Subscribe-UI + Double-Opt-In
-- Migration: 0025_newsletter_subscribers.sql

CREATE TABLE IF NOT EXISTS wirtschaft2.newsletter_subscribers (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  locale VARCHAR(5) NOT NULL DEFAULT 'de',
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',  -- PENDING, VERIFIED, UNSUBSCRIBED
  verify_token VARCHAR(64) NOT NULL UNIQUE,
  verified_at TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ,
  source VARCHAR(50),  -- hero, footer, beta-page
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_newsletter_status
  ON wirtschaft2.newsletter_subscribers (status);
CREATE INDEX IF NOT EXISTS idx_newsletter_token
  ON wirtschaft2.newsletter_subscribers (verify_token);
