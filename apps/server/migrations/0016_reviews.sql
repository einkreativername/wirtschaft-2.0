-- 0016_reviews.sql
-- WIRtschaft 2.0 — Produkt-Reviews (Welle 7 Plan 02)
-- Bewertungen für gekaufte Produkte, mit Aggregate-View

SET search_path TO wirtschaft2, public;

CREATE TABLE IF NOT EXISTS reviews (
  id            BIGSERIAL PRIMARY KEY,
  product_id    BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id      BIGINT NOT NULL REFERENCES orders(id),
  rating        SMALLINT NOT NULL,
  title         VARCHAR(200),
  body          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,
  CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_reviews_product_user_order
  ON reviews(product_id, user_id, order_id)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);

-- Aggregate-View (read-only, wird von Product-Rating-Endpoint verwendet)
CREATE OR REPLACE VIEW product_ratings AS
SELECT
  product_id,
  COUNT(*)::INTEGER                     AS review_count,
  ROUND(AVG(rating)::NUMERIC, 2)        AS avg_rating,
  MIN(rating)::SMALLINT                 AS min_rating,
  MAX(rating)::SMALLINT                 AS max_rating,
  COUNT(*) FILTER (WHERE rating = 5)::INTEGER AS count_5,
  COUNT(*) FILTER (WHERE rating = 4)::INTEGER AS count_4,
  COUNT(*) FILTER (WHERE rating = 3)::INTEGER AS count_3,
  COUNT(*) FILTER (WHERE rating = 2)::INTEGER AS count_2,
  COUNT(*) FILTER (WHERE rating = 1)::INTEGER AS count_1
FROM reviews
WHERE deleted_at IS NULL
GROUP BY product_id;
