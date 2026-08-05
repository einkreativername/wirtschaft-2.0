-- Welle 11 #11-8: Review-Helpful-Votes
-- Toggle-Endpoint: User können Reviews als "hilfreich" marknen (1 Vote pro User pro Review).
-- Sort-Option `helpful` in Review-List (Anzahl helpful desc).
--
-- Migration 0023 — idempotent (CREATE TABLE IF NOT EXISTS + ON CONFLICT).

CREATE TABLE IF NOT EXISTS wirtschaft2.review_helpful_votes (
  id              BIGSERIAL PRIMARY KEY,
  review_id       BIGINT NOT NULL REFERENCES wirtschaft2.reviews(id) ON DELETE CASCADE,
  user_id         BIGINT NOT NULL REFERENCES wirtschaft2.users(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(review_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_review_helpful_review ON wirtschaft2.review_helpful_votes(review_id);
CREATE INDEX IF NOT EXISTS idx_review_helpful_user ON wirtschaft2.review_helpful_votes(user_id);

-- Comment
COMMENT ON TABLE wirtschaft2.review_helpful_votes IS 'Welle 11 #11-8: 1 Vote pro User pro Review. Sort-Option "helpful" in /products/:id/reviews.';
