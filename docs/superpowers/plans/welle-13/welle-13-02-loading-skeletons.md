# W13-2 — Loading-Skeletons

> **Status:** Draft
> **Aufwand:** 0.5d
> **Spec:** `docs/superpowers/specs/welle-13.md` (AD-13.1)

## Goal

Jede Haupt-View zeigt während Datenladung ein Skeleton (kein weißer Bildschirm, kein "springender" Content).

## Scope

### A. UI-Primitive

| Datei | Zweck |
|---|---|
| `apps/webapp/src/components/ui/Skeleton.tsx` | shadcn-Style (animated pulse, div mit bg-muted + animate-pulse) |
| `apps/webapp/src/components/ui/SkeletonText.tsx` | Convenience für Text-Zeilen (width: string, lines: number) |

### B. Skeletons pro View

| Datei | Wo rendern |
|---|---|
| `apps/webapp/src/components/discover/DiscoverSkeleton.tsx` | DiscoverPage während useQuery |
| `apps/webapp/src/components/products/ProductDetailSkeleton.tsx` | ProductDetailPage |
| `apps/webapp/src/components/orders/OrdersListSkeleton.tsx` | OrdersListPage |
| `apps/webapp/src/components/orders/OrderDetailSkeleton.tsx` | OrderDetailPage |
| `apps/webapp/src/components/cart/CartSkeleton.tsx` | CartPage |
| `apps/webapp/src/components/messages/MessagesSkeleton.tsx` | MessagesPage |
| `apps/webapp/src/components/profile/ProfileSkeleton.tsx` | ProfilePage |
| `apps/webapp/src/components/groups/GroupDashboardSkeleton.tsx` | GroupDashboard |

(8 Skeletons, nicht 6 — die Spec zählte 6, hier sind 8 für mehr Coverage)

### C. Hookup-Pattern

```tsx
// Standard TanStack Query Pattern
const { data, isLoading } = useQuery(...);

if (isLoading) return <DiscoverSkeleton />;
if (!data) return <EmptyState ... />;
return <DiscoverContent data={data} />;
```

Helper-Hook `useQueryWithSkeleton(queryFn, options)` der `isLoading → Skeleton` automatisch rendert (optional).

### D. Skeleton-Design-Prinzipien

- **Layout-Treue**: Skeleton spiegelt finales Layout (kein springender Content)
- **Dunkel/Hell**: funktioniert in beiden Themes
- **Pulse-Animation**: 2s cycle, dezent (nicht ablenkend)
- **Block-Höhen**: text → h-4, image → h-48, button → h-10

## Implementation

```
src/
  components/ui/
    Skeleton.tsx              (NEU — primitive)
    SkeletonText.tsx          (NEU — convenience)
  components/
    discover/DiscoverSkeleton.tsx
    products/ProductDetailSkeleton.tsx
    orders/OrdersListSkeleton.tsx
    orders/OrderDetailSkeleton.tsx
    cart/CartSkeleton.tsx
    messages/MessagesSkeleton.tsx
    profile/ProfileSkeleton.tsx
    groups/GroupDashboardSkeleton.tsx
  pages/
    discover/DiscoverPage.tsx            (MODIFY)
    products/ProductDetail.tsx           (MODIFY)
    orders/OrdersListPage.tsx            (MODIFY)
    orders/OrderDetailPage.tsx           (MODIFY)
    cart/CartPage.tsx                    (MODIFY)
    messages/MessagesPage.tsx            (MODIFY)
    me/ProfilePage.tsx                   (MODIFY)
    groups/producer/GroupDashboard.tsx   (MODIFY)
```

## Acceptance

- [ ] `Skeleton` Component (mit Tests: rendert div, hat animate-pulse class, optional width/height)
- [ ] `SkeletonText` Component (mit Tests: lines prop, gap, last-line-width)
- [ ] 8 View-Skeletons (Discover, Product, Orders, OrderDetail, Cart, Messages, Profile, GroupDashboard)
- [ ] Jedes Skeleton layout-treu (kein springender Content, gleiche Proportionen)
- [ ] Dark/Light-Theme unterstützt
- [ ] Pulse-Animation läuft (nicht zu schnell, nicht zu langsam)
- [ ] Skeleton-Snapshot-Tests pro View (verhindert versehentliche Änderungen)
- [ ] Typecheck, Lint, Tests grün
- [ ] Manual-Test: DevTools Network Throttling "Slow 3G" → Skeleton sichtbar, kein weißer Screen
