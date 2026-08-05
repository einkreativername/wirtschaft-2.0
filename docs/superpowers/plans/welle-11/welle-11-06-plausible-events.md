# Welle 11 Plan 06: Plausible Custom Events UI

> **Status:** Draft
> **Aufwand:** 0.5 Tage
> **Spec:** 11-6 Email + Marketing Polish

## Goal

Helper-Component + deklaratives Tracking für alle wichtigen User-Actions. Admin-Dashboard zeigt Top-Events.

## Bestehend (Welle 6)

- `plausible.ts` mit `trackEvent()` + `PlausibleEvent` Helper
- Initial: 4 Events (signup, login, first_order, review_created)

## Was fehlt

- Erweiterte Helper für 7 weitere Events
- Admin-Dashboard: Top-Events der letzten 7/30 Tage (via Plausible-API)
- Plausible-API-Proxy (CORS)

## Event-Liste (komplett)

| Event | Trigger | Props |
|-------|---------|-------|
| `signup` | Registration complete | `{ role }` |
| `login` | Login success | — |
| `logout` | Logout click | — |
| `first_order` | Erste Bestellung | `{ totalCents }` |
| `review_created` | Review submit | `{ productId, rating }` |
| `product_favorited` | Favorite toggle on | `{ productId }` |
| `group_favorited` | Group favorite toggle on | `{ groupId }` |
| `newsletter_subscribed` | Newsletter form submit | — |
| `beta_signup` | Beta-Signup | — |
| `admin_action` | Admin clicks action | `{ action, targetType, targetId }` |
| `pilot_region_registered` | Pilot signup | `{ name }` |

## Frontend-Helper

```typescript
// lib/plausible.ts (Update)
export const PlausibleEvent = {
  signup(role: string) { trackEvent('signup', { props: { role } }); },
  login() { trackEvent('login'); },
  // ... etc
};
```

## Admin-Dashboard

`/admin/analytics`:
- Top-10-Events letzte 7 Tage
- Trend-Chart (Recharts)
- Filter: Zeitraum, Event-Name
- Backend-Proxy: `GET /admin/analytics/plausible?period=7d&event=signup`

## Acceptance

- [ ] 11 Events tracked via Helper
- [ ] Admin-Dashboard zeigt Plausible-Daten
- [ ] Plausible-API-Proxy mit Auth (Plausible-API-Key in env)
- [ ] Tests grün
