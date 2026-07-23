-- 0011_carts_orders_payments.sql
-- WIRtschaft 2.0 — Cart + Orders + Payments (Welle 5 Plan 04)
-- DB-persistenter Cart (nicht localStorage), Single-Producer pro Cart, Stripe-PaymentIntents
-- mit Idempotency-Key über stripe_webhook_events

SET search_path TO wirtschaft2, public;

-- ─── Carts ───────────────────────────────────────────────────────
-- Single-Producer pro Cart (1 cart = 1 order = 1 group)
-- Vereinfachung ggü. 1.0 (kein Multi-Producer-Cart)
CREATE TABLE IF NOT EXISTS carts (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id BIGINT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE | CONVERTED | ABANDONED
  converted_to_order_id BIGINT,                 -- FK nach orders (post-checkout)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_cart_status CHECK (status IN ('ACTIVE', 'CONVERTED', 'ABANDONED'))
);

-- Nur 1 ACTIVE cart pro user (Single-Producer-Garantie)
CREATE UNIQUE INDEX IF NOT EXISTS idx_carts_user_active
  ON carts(user_id) WHERE status = 'ACTIVE';

CREATE INDEX IF NOT EXISTS idx_carts_group_id ON carts(group_id);
CREATE INDEX IF NOT EXISTS idx_carts_user_id ON carts(user_id);

-- ─── Cart-Items ──────────────────────────────────────────────────
-- Snapshot des unit_price beim Add (damit Preisänderungen am Produkt
-- nicht den laufenden Cart verändern)
CREATE TABLE IF NOT EXISTS cart_items (
  id BIGSERIAL PRIMARY KEY,
  cart_id BIGINT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1 Item pro (cart, product) — UPDATE inkrementiert quantity
CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_cart_product
  ON cart_items(cart_id, product_id);

CREATE INDEX IF NOT EXISTS idx_cart_items_product_id ON cart_items(product_id);

-- ─── Orders ──────────────────────────────────────────────────────
-- Status-State-Machine: PENDING → CONFIRMED → PREPARING → READY → COMPLETED
-- (CANCELED + REFUNDED als terminal-states)
CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  consumer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  group_id BIGINT NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  subtotal_cents BIGINT NOT NULL CHECK (subtotal_cents >= 0),
  platform_fee_cents BIGINT NOT NULL CHECK (platform_fee_cents >= 0),
  total_cents BIGINT NOT NULL CHECK (total_cents >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'EUR',
  stripe_payment_intent_id TEXT UNIQUE,
  billing_address JSONB NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  canceled_at TIMESTAMPTZ,
  CONSTRAINT chk_order_status CHECK (status IN ('PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELED', 'REFUNDED'))
);

CREATE INDEX IF NOT EXISTS idx_orders_consumer_id ON orders(consumer_id);
CREATE INDEX IF NOT EXISTS idx_orders_group_id ON orders(group_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_stripe_pi_id ON orders(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

-- ─── Order-Items (Snapshot) ──────────────────────────────────────
-- Snapshot der Produkt-Daten zum Bestellzeitpunkt (Name, Preis, Quantity)
CREATE TABLE IF NOT EXISTS order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,                    -- Snapshot
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
  total_cents BIGINT NOT NULL CHECK (total_cents >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);

-- ─── Payments ────────────────────────────────────────────────────
-- Stripe-PaymentIntent-Tracking
CREATE TABLE IF NOT EXISTS payments (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT NOT NULL UNIQUE,
  amount_cents BIGINT NOT NULL CHECK (amount_cents >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'EUR',
  status VARCHAR(32) NOT NULL,  -- PENDING | SUCCEEDED | FAILED | REFUNDED
  stripe_charge_id TEXT,
  failure_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_payment_status CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'))
);

CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id);

-- ─── Stripe-Webhook-Events (Idempotency) ─────────────────────────
-- Stripe sendet Webhooks mehrfach — wir deduplizieren über event.id
CREATE TABLE IF NOT EXISTS stripe_webhook_events (
  id BIGSERIAL PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  event_type VARCHAR(64) NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_type ON stripe_webhook_events(event_type);

-- ─── Trigger: cart.updated_at auto-update ────────────────────────
CREATE OR REPLACE FUNCTION update_cart_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_cart_updated_at ON carts;
CREATE TRIGGER trg_cart_updated_at
  BEFORE UPDATE ON carts
  FOR EACH ROW
  EXECUTE FUNCTION update_cart_updated_at();

DROP TRIGGER IF EXISTS trg_cart_item_updated_at ON cart_items;
CREATE TRIGGER trg_cart_item_updated_at
  BEFORE UPDATE ON cart_items
  FOR EACH ROW
  EXECUTE FUNCTION update_cart_updated_at();

CREATE OR REPLACE FUNCTION update_order_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_order_updated_at ON orders;
CREATE TRIGGER trg_order_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_order_updated_at();

CREATE OR REPLACE FUNCTION update_payment_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_payment_updated_at ON payments;
CREATE TRIGGER trg_payment_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_payment_updated_at();
