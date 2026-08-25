# W13-3 — Empty-States

> **Status:** Draft
> **Aufwand:** 0.5d
> **Spec:** `docs/superpowers/specs/welle-13.md` (AD-13.1)

## Goal

Wenn eine Haupt-View keine Daten hat, zeigt sie eine freundliche Empty-State-Component (kein leerer weißer Bereich, der wie ein Fehler wirkt).

## Scope

### A. UI-Primitive

| Datei | Zweck |
|---|---|
| `apps/webapp/src/components/ui/EmptyState.tsx` | icon + title + description + optional CTA |

API:
```typescript
interface EmptyStateProps {
  icon?: ReactNode;       // Material Symbol name oder JSX
  title: string;          // z.B. "Noch keine Bestellungen"
  description?: string;   // z.B. "Entdecke regionale Produkte in deiner Nähe"
  action?: {              // Optional CTA
    label: string;
    to?: string;          // für interne Links
    onClick?: () => void;
  };
  testId?: string;
}
```

### B. Empty-States pro View

| Datei | Wann | Title | CTA |
|---|---|---|---|
| `apps/webapp/src/components/orders/OrdersEmpty.tsx` | OrdersListPage leer | "Du hast noch keine Bestellungen" → Discover | "Jetzt entdecken" → /discover |
| `apps/webapp/src/components/cart/CartEmpty.tsx` | CartPage leer | "Dein Warenkorb ist leer" → Discover | "Produkte entdecken" → /discover |
| `apps/webapp/src/components/favorites/FavoritesEmpty.tsx` | FavoritesPage leer | "Noch keine Favoriten" | "Entdecken" → /discover |
| `apps/webapp/src/components/messages/MessagesEmpty.tsx` | MessagesPage leer | "Keine Nachrichten" | (kein CTA) |
| `apps/webapp/src/components/products/SearchEmpty.tsx` | SearchPage keine Treffer | "Keine Ergebnisse für „{{query}}"" | "Filter zurücksetzen" |
| `apps/webapp/src/components/admin/UsersEmpty.tsx` | AdminUsersPage leer (unwahrscheinlich) | "Keine Nutzer gefunden" | "Filter anpassen" |
| `apps/webapp/src/components/groups/ProducerNoGroup.tsx` | GroupDropdown für PRODUCER ohne Group | "Du bist noch in keiner Producer-Group" | (Hinweis: "Tritt einer Group bei oder gründe eine") |

(7 Empty-States)

### C. Hookup-Pattern

```tsx
const { data, isLoading } = useQuery(...);

if (isLoading) return <DiscoverSkeleton />;
if (!data || data.length === 0) return <OrdersEmpty />;  // ← Empty-State hier
return <OrdersList orders={data} />;
```

### D. Empty-State-Design-Prinzipien

- **Icon immer vorhanden** (Material Symbol, `text-6xl text-muted-foreground/30`)
- **Title prägnant** (max 5 Wörter, deutsch)
- **Description freundlich** (nicht "Keine Daten", sondern "Du hast noch keine...")
- **CTA wo sinnvoll** (nicht erzwungen — leere Messages brauchen keinen CTA)
- **Visuell abgesetzt** (padding, zentriert, muted colors)

## Implementation

```
src/
  components/ui/EmptyState.tsx                    (NEU)
  components/orders/OrdersEmpty.tsx
  components/cart/CartEmpty.tsx
  components/favorites/FavoritesEmpty.tsx
  components/messages/MessagesEmpty.tsx
  components/products/SearchEmpty.tsx
  components/admin/UsersEmpty.tsx
  components/groups/ProducerNoGroup.tsx
  pages/
    orders/OrdersListPage.tsx                     (MODIFY)
    cart/CartPage.tsx                             (MODIFY)
    favorites/FavoritesPage.tsx                   (MODIFY)
    messages/MessagesPage.tsx                     (MODIFY)
    search/SearchPage.tsx                         (MODIFY)
    admin/UserManagement.tsx                      (MODIFY)
```

## Acceptance

- [ ] `EmptyState` Component (mit Tests: alle 4 Slots, optional, defaults)
- [ ] 7 View-spezifische Empty-State-Components
- [ ] Jeder Empty-State hat freundlichen deutschen Text (nicht "No data")
- [ ] CTA-Buttons funktionieren (interne Routes / onClick)
- [ ] Dark/Light-Theme unterstützt
- [ ] Snapshot-Tests pro Empty-State (verhindert Text-Drift)
- [ ] Typecheck, Lint, Tests grün
- [ ] Manual-Test: Fresh-User-Login → leere Orders, Cart, Favorites, Messages zeigen Empty-States (nicht leere Seiten)
