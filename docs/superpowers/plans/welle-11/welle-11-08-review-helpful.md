# Welle 11 Plan 08: Review-Helpful-Votes

> **Status:** Draft
> **Aufwand:** 0.5 Tage
> **Spec:** 11-8 User-Engagement-Plus

## Goal

User können Reviews als "hilfreich" marknen. Sortierung nach "most helpful".

## Bestehend

- `reviewService` (Welle 7) — Create/List/Update

## Was fehlt

- Tabelle `review_helpful_votes` (reviewId, userId, createdAt)
- Endpoint: `POST /reviews/:id/helpful` (toggle)
- Sort-Option in Review-List: `helpful`
- Anzeige: "X von Y fanden das hilfreich"

## Schema (Migration 0024)

```sql
CREATE TABLE wirtschaft2.review_helpful_votes (
  id BIGSERIAL PRIMARY KEY,
  review_id BIGINT NOT NULL REFERENCES wirtschaft2.reviews(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES wirtschaft2.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(review_id, user_id)
);
CREATE INDEX idx_review_helpful_review ON wirtschaft2.review_helpful_votes(review_id);
```

## Backend

```typescript
// reviewHelpfulService.ts
export const reviewHelpfulService = {
  async toggle(reviewId, userId) {
    // Try delete, if not found then insert
    // Return new state (helpful: boolean, count: number)
  },
  async countForReview(reviewId) {
    // SELECT COUNT(*)
  },
};
```

## Frontend

- "Hilfreich" Button auf jeder Review-Card
- Toggle-State (gefüllt vs leer)
- Count: "12 von 18 fanden das hilfreich"
- Sort-Option in ReviewsSection: `helpful` (default: newest)

## Acceptance

- [ ] Migration 0024 idempotent
- [ ] Toggle-Endpoint mit Optimistic-UI
- [ ] Sort-Option `helpful` in ReviewsSection
- [ ] Owner kann eigene Reviews nicht als hilfreich markieren
- [ ] 1 Vote pro User pro Review
- [ ] Tests grün
