# W12-14 — Header-Makeover

> **Status:** ✅ Implementation done, Tests + Commit pending (Track A)
> **Aufwand:** ~1d (Implementation) + 30min (Tests + Commit)
> **Branch:** arbeitet auf `main` (Working-Tree, uncommitted)

## Goal

Alle wesentlichen Routen aus dem AppShell-Header erreichbar machen — nicht nur über Sub-Pages vergraben. Cart, Favorites, Messages, Orders, Admin-Sub-Routen, Municipal-Sub-Routen, Producer-Group-Dropdown. Plus Mobile-Burger-Menü.

## Scope

### A. Counter-Komponenten (TanStack-Query, abgeleitet aus existierenden Hooks)

| Counter | Hook | Datei | Ableitung |
|---|---|---|---|
| Cart | `useCart` | `apps/webapp/src/lib/cart.ts` | `items.length` |
| Messages (unread) | `useThreads` | `apps/webapp/src/lib/messages.ts` | `sum(threads[].unreadCount)` |
| Favorites | `useFavorites()` | `apps/webapp/src/lib/favorites.ts` | `totalGroups + totalProducts` |
| Orders | `useOpenOrdersCount` | `apps/webapp/src/lib/orders.ts:126` | `number` |

Alle Hooks existieren bereits — keine neuen Backend-Endpoints nötig.

### B. Neue Header-Komponenten

| Datei | Zweck | Zeilen |
|---|---|---|
| `src/components/layout/HeaderIcon.tsx` | Generischer Icon-Link + Counter-Badge (rot, 9+ cap) | 42 |
| `src/components/layout/HeaderIcons.tsx` | CartIcon, FavoritesIcon, MessagesIcon, OrdersIcon (useHeaderIcon) | 70 |
| `src/components/layout/NavDropdown.tsx` | Generischer Dropdown-Wrapper (Outside-Click, Escape, ARIA) | 118 |
| `src/components/layout/AdminDropdown.tsx` | 11 Admin-Sub-Routen (ADMIN-Role) | 28 |
| `src/components/layout/RegionDropdown.tsx` | 2 Municipal-Sub-Routen (MUNICIPAL/ADMIN) | 19 |
| `src/components/layout/GroupDropdown.tsx` | Producer-Group mit Multi-Group-Selector | 194 |
| `src/components/layout/MobileNav.tsx` | Burger-Drawer mit allen Links (sichtbar <md) | 193 |

### C. AppShell-Änderungen

`src/components/layout/AppShell.tsx` (modifiziert):
- Import der 7 neuen Komponenten
- `<GroupDropdown>`, `<AdminDropdown>`, `<RegionDropdown>` in Desktop-Nav zwischen `Suche` und `Profil`
- Cart/Favorites/Messages/Orders-Icons in Auth-Header-Cluster (vor NotificationBell, nach RoleSwitcher)
- `<MobileNav>` ganz rechts (immer sichtbar, intern mit md:hidden)
- RoleSwitcher bleibt unverändert (W12-10)

### D. Behavior

- **Counter live**: TanStack-Query-Polling (in Hooks definiert) → automatisch aktualisiert
- **Counter nach Mutation**: z.B. Add-to-Cart invalidiert `useCart`-Query, Counter springt sofort hoch
- **Counter-Format**: 1-9 = Zahl, 10+ = "9+", Badge rot, top-right, absolute positioned
- **Sichtbarkeit Header-Icons**: nur `isAuthenticated` (sonst versteckt — Login-Button prominent)
- **Sichtbarkeit Admin/Region-Dropdowns**: Conditional auf `hasRole(user, 'ADMIN' | 'MUNICIPAL')`
- **Sichtbarkeit Group-Dropdown**: `hasRole(user, 'PRODUCER' | 'ADMIN')` UND mind. 1 Group-Membership
- **Mobile Burger**: alle Links aus Desktop-Header + Counter, gruppiert nach Sektion

### E. A11y

- `aria-label` an allen Icon-Links (dynamisch mit Counter: "Warenkorb (3)")
- `aria-haspopup="menu"` + `aria-expanded` an allen Dropdown-Triggern
- `role="menu"` + `role="menuitem"` an Dropdown-Items
- `Escape` schließt Dropdown
- Outside-Click schließt Dropdown
- Route-Change schließt Dropdown
- Keyboard: Tab-Navigation funktioniert
- Mobile-Drawer: Focus-Trap (TODO: bestätigen in W12-11 Browser-Audit)

## Out of Scope

- Neue Backend-Endpoints
- Cart-Checkout-Flow Änderungen
- Producer-Group-Create-Flow
- WebSocket für Live-Counter (Polling reicht)
- `HeaderNav.tsx` als separater Container (AppShell bleibt Layout-Owner)

## Implementation-Status

| Komponente | Status | Verifiziert |
|---|---|---|
| `HeaderIcon.tsx` | ✅ implementiert | typecheck, lint |
| `HeaderIcons.tsx` (4 Exports) | ✅ implementiert | typecheck, lint |
| `NavDropdown.tsx` | ✅ implementiert | typecheck, lint |
| `AdminDropdown.tsx` | ✅ implementiert | typecheck, lint |
| `RegionDropdown.tsx` | ✅ implementiert | typecheck, lint |
| `GroupDropdown.tsx` | ✅ implementiert | typecheck, lint |
| `MobileNav.tsx` | ✅ implementiert | typecheck, lint |
| `AppShell.tsx` (Wire-up) | ✅ implementiert | typecheck, lint, AppShell.test.tsx (2/2) |
| Tests für neue Komponenten | ⏳ pending | Track A — fehlt noch |
| Tests für `useOpenOrdersCount` | ⏳ pending | Track A — fehlt noch |
| Build (`pnpm build`) | ✅ grün | 5.5s, alle Chunks |
| Commit | ⏳ pending | Track A — fehlt noch |
| Re-Deploy Vercel | ⏳ pending | Track A — fehlt noch |

## Acceptance Criteria (Track-A-Closure)

- [ ] `useOpenOrdersCount` hat Unit-Tests (in `apps/webapp/src/lib/__tests__/orders.test.ts` oder co-located)
- [ ] Snapshot-Tests für: `HeaderIcon`, `NavDropdown`, `AdminDropdown`, `RegionDropdown`, `GroupDropdown`, `MobileNav`
- [ ] Test-Coverage der neuen Dateien ≥ 70%
- [ ] Conventional-Commit: `feat(webapp): W12-14 header makeover (counters + dropdowns + mobile nav)`
- [ ] Push → Vercel-Auto-Deploy ODER manueller Re-Deploy (siehe `scripts/redeploy-webapp.sh`)
- [ ] Smoke-Test auf https://wirtschaft-2-0.vercel.app — Header zeigt alle neuen Icons/Dropdowns
- [ ] `welle-12-00-overview.md` Status aktualisiert (✅ in Tabelle) — bereits gemacht

## Test-Strategie (was zu schreiben ist)

```typescript
// apps/webapp/src/lib/__tests__/orders.test.ts
describe('useOpenOrdersCount', () => {
  it('returns 0 when no orders')
  it('counts only orders with status OPEN or CONFIRMED (excludes DELIVERED, CANCELLED)')
  it('updates after mutation invalidation')
  it('refetches every 30s polling interval')
})

// apps/webapp/src/components/layout/__tests__/HeaderIcon.test.tsx
describe('HeaderIcon', () => {
  it('renders link with aria-label')
  it('shows counter badge when count > 0')
  it('caps counter at "9+" when count >= 10')
  it('hides badge when count = 0')
  it('aria-label includes count when > 0')
})

// apps/webapp/src/components/layout/__tests__/NavDropdown.test.tsx
describe('NavDropdown', () => {
  it('renders trigger with aria-expanded=false initially')
  it('toggles open on click')
  it('closes on outside click')
  it('closes on Escape')
  it('closes on route change')
  it('marks active item with bg-muted')
})

// Admin/Region/Group-Dropdown: Test via NavDropdown-Snapshot (nur items-Array testen)
// GroupDropdown: zusätzlich Test für Multi-Group-Selector (2+ Groups)
```
