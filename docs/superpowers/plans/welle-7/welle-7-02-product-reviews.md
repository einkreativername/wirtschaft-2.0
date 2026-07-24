# Welle 7 Plan 02: Produkt-Bewertungen (Reviews)

> **Status:** Draft
> **Aufwand:** 1 Tag

## Goal

Consumer können nach einer abgeschlossenen Bestellung (COMPLETED) ein Review für das bestellte Produkt schreiben. Producer sehen Reviews ihrer Produkte im Dashboard. Reviews aggregieren zu `avgRating` + `reviewCount`.

## Schema (Migration 0017)

```sql
CREATE TABLE IF NOT EXISTS wirtschaft2.reviews (
  id              BIGSERIAL PRIMARY KEY,
  product_id      BIGINT NOT NULL REFERENCES wirtschaft2.products(id) ON DELETE CASCADE,
  user_id         BIGINT NOT NULL REFERENCES wirtschaft2.users(id) ON DELETE CASCADE,
  order_id        BIGINT NOT NULL REFERENCES wirtschaft2.orders(id), -- FK für "hat bestellt"
  rating          SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title           VARCHAR(200),
  body            TEXT,
  is_verified_purchase BOOLEAN NOT NULL DEFAULT TRUE, -- immer true (via order_id)
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ,
  UNIQUE(product_id, user_id, order_id) -- nur 1 Review pro Produkt/Bestellung
);

CREATE INDEX idx_reviews_product_id ON wirtschaft2.reviews(product_id);
CREATE INDEX idx_reviews_user_id ON wirtschaft2.reviews(user_id);

-- Aggregate-View (wird von read-Endpoints verwendet)
CREATE OR REPLACE VIEW wirtschaft2.product_ratings AS
SELECT
  product_id,
  COUNT(*)        AS review_count,
  AVG(rating)::NUMERIC(3,2) AS avg_rating,
  MIN(rating)     AS min_rating,
  MAX(rating)     AS max_rating,
  -- Verteilung
  COUNT(*) FILTER (WHERE rating = 5) AS count_5,
  COUNT(*) FILTER (WHERE rating = 4) AS count_4,
  COUNT(*) FILTER (WHERE rating = 3) AS count_3,
  COUNT(*) FILTER (WHERE rating = 2) AS count_2,
  COUNT(*) FILTER (WHERE rating = 1) AS count_1
FROM reviews
WHERE deleted_at IS NULL
GROUP BY product_id;
```

## Backend

### reviewService

```typescript
interface CreateReviewInput {
  productId: number;
  orderId: number;
  rating: 1 | 2 | 3 | 4 | 5;
  title?: string;
  body?: string;
}

// Prüfungen:
// 1. Order gehört zum User (IDOR-check)
// 2. Order ist COMPLETED
// 3. Produkt gehört zur Order (order_items)
// 4. Noch kein Review für diese product+order Kombination
// 5. Rating 1-5
```

### Endpoints

| Method | Path | Auth | Beschreibung |
|--------|------|------|-------------|
| POST | `/products/:id/reviews` | ✓ | Review erstellen |
| GET | `/products/:id/reviews` | — | Alle Reviews für Produkt (paginated) |
| GET | `/products/:id/rating` | — | Aggregat (avg, count, distribution) |
| DELETE | `/reviews/:id` | ✓ | Review löschen (nur Owner's oder Admin) |

### Rating im Product-Detail

Product-Schema um `avgRating` und `reviewCount` erweitern (aus View, kein redundantes Speichern).

## Frontend

### ProductDetail-Seite erweitern

- **Reviews-Section**: unter Produkttabelle
  - Durchschnitts-Rating mit Sternen (★ ★★ ★★★)
  - Verteilungs-Balken (5★: ████░ 40%)
  - Review-Liste (paginated, 10/page)
  - "Review schreiben" Button → Modal (nur wenn bestellt + completed)
- **Review-Modal**:
  - Sterne klicken (1-5)
  - Titel (optional)
  - Text (optional, max 1000 Zeichen)
  - Submit

### GroupDashboard erweitern

- Tab "Reviews" → alle Reviews für Produkte dieser Group
- Durchschnitt über alle Group-Produkte

## Tests

- [ ] POST review ohne Order → 403
- [ ] POST review für non-COMPLETED order → 400
- [ ] POST review duplicate (same product+order) → 409
- [ ] POST review rating out of range → 400
- [ ] GET /products/:id/reviews → paginated list
- [ ] GET /products/:id/rating → aggregate values
- [ ] DELETE review by non-owner → 403
- [ ] Review appears in ProductDetail after creation

## Quality Gates

- [ ] Alle Tests grün
- [ ] IDOR-safe: User kann nur eigene Orders reviewen
- [ ] Ein Review pro Order-Produkt-Kombination (UNIQUE constraint)
