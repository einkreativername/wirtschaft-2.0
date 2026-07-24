# Welle 7 Plan 03: Favoriten + Wunschliste

> **Status:** Draft
> **Aufwand:** 0.5 Tage

## Goal

User können Gruppen und Produkte speichern ("Favoriten"). Schnelle Toggle-UI mit Herzen-Icon auf GroupCards und ProductCards.

## Schema (Migration 0018)

```sql
CREATE TABLE IF NOT EXISTS wirtschaft2.favorites (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT NOT NULL REFERENCES wirtschaft2.users(id) ON DELETE CASCADE,
  target_type VARCHAR(16) NOT NULL CHECK (target_type IN ('group', 'product')),
  target_id  BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, target_type, target_id)
);

CREATE INDEX idx_favorites_user_id ON wirtschaft2.favorites(user_id);
CREATE INDEX idx_favorites_target ON wirtschaft2.favorites(target_type, target_id);
```

## Backend

### favoriteService

```typescript
toggleFavorite(userId, targetType, targetId): { isFavorited: boolean }
listFavorites(userId, targetType?, page?, limit?): PaginatedResult
```

### Endpoints

| Method | Path | Auth | Beschreibung |
|--------|------|------|-------------|
| GET | `/favorites` | ✓ | Alle Favoriten (gruppen + produkte) |
| POST | `/favorites` | ✓ | Toggle (body: `{ targetType, targetId }`) |
| DELETE | `/favorites/:type/:id` | ✓ | Einzelner Favorit entfernen |

## Frontend

### FavoriteToggle-Komponente

```tsx
// components/ui/FavoriteToggle.tsx
interface Props {
  targetType: 'group' | 'product';
  targetId: number;
  initialFavorited?: boolean;
  size?: 'sm' | 'md';
}
```

- Herz-Icon (material-symbols: favorite / favorite_border)
- Klick → optimistic toggle via TanStack Mutation
- Kein Deduplizierungs-Bounce nötig (Toggle = sicher)

### GroupCard/ProductCard erweitern

- Herz-Button rechts oben (oder in Card-Action)
- Bei favorited → filled heart, else outline
- Hover: leichter Scale

## Tests

- [ ] POST /favorites toggle ON → 200 + isFavorited=true
- [ ] POST /favorites toggle OFF (second call) → 200 + isFavorited=false
- [ ] GET /favorites → paginated list
- [ ] DELETE /favorites/group/123 → 204
- [ ] toggle favorite unauthenticated → 401
