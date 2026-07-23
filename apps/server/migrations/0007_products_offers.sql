-- 0007_products_offers.sql
-- WIRtschaft 2.0 — Catalog (Product + Offer)
-- ADR-0007 Rev1: group_id statt producer_id (group-basierte Architektur)

SET search_path TO wirtschaft2, public;

-- ─── Products (Katalog) ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE,
  description TEXT,
  -- Categorization
  category VARCHAR(64) NOT NULL,           -- 'GEMUESE', 'BROT', 'MOEBEL', 'WERKZEUG', 'TEXTILIEN', 'SONSTIGE'
  -- Pricing + Unit
  unit VARCHAR(32) NOT NULL DEFAULT 'stueck',  -- 'kg', 'liter', 'stueck', 'bund', 'karton'
  price_cents BIGINT NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'EUR',
  -- Stock
  stock_quantity INTEGER NOT NULL DEFAULT 0,  -- -1 = unlimited
  min_order_quantity INTEGER NOT NULL DEFAULT 1,
  max_order_quantity INTEGER,
  -- Media
  image_url TEXT,
  -- Flags
  is_organic BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  -- Stats
  view_count INTEGER NOT NULL DEFAULT 0,
  order_count INTEGER NOT NULL DEFAULT 0,
  -- Metadata
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Audit
  created_by BIGINT NOT NULL REFERENCES users(id),
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_products_group_id ON products(group_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category) WHERE deleted_at IS NULL AND is_active = true;
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_deleted_at ON products(deleted_at);

-- ─── Offers (Verfügbarkeits-Zeitfenster) ───────────────────────

CREATE TABLE IF NOT EXISTS offers (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  available_from TIMESTAMPTZ NOT NULL,
  available_until TIMESTAMPTZ,
  quantity INTEGER NOT NULL,
  reserved_quantity INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL DEFAULT 'AVAILABLE' CHECK (
    status IN ('AVAILABLE', 'RESERVED', 'SOLD_OUT', 'EXPIRED')
  ),
  notes TEXT,
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_offers_product_id ON offers(product_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_offers_status ON offers(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_offers_available_from ON offers(available_from) WHERE deleted_at IS NULL;
