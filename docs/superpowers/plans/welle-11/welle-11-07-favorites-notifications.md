# Welle 11 Plan 07: Favorites-Notifications

> **Status:** Draft
> **Aufwand:** 0.5 Tage
> **Spec:** 11-7 User-Engagement-Plus

## Goal

Wenn favoriter Group ein neues Produkt postet → Web-Push an User (Rate-Limited).

## Bestehend

- `favoriteService` (Welle 7) — Toggle + List
- `notificationService` (Welle 7) — In-App + Push
- `pushService` (Welle 4) — Web-Push via VAPID

## Was fehlt

- DB-Trigger oder Service-Hook: `product.created` → notification.fanout
- Rate-Limit-Logik: max 1 Push pro Group pro User pro Tag
- User-Setting: `notifyOnFavoriteGroupNewProduct: boolean` (default true)
- Web-Push-Versand mit Deep-Link

## Implementation

```typescript
// productService.ts
async createProduct(...) {
  // ... existing logic ...
  
  // NEU: Notify all favoriting users
  await favoriteService.notifyProductCreated(product);
}
```

```typescript
// favoriteService.ts
async notifyProductCreated(product) {
  const fans = await db.select({ userId: favorites.userId })
    .from(favorites)
    .where(and(
      eq(favorites.targetType, 'group'),
      eq(favorites.targetId, product.groupId),
    ));
  
  for (const { userId } of fans) {
    // Rate-Limit: skip if same group sent today
    const alreadyNotified = await notificationService.hasRecentNotification(
      userId, 'favorite_group_new_product', product.groupId, '24h'
    );
    if (alreadyNotified) continue;
    
    await notificationService.createAndPush(userId, {
      type: 'favorite_group_new_product',
      title: `Neues Produkt: ${product.name}`,
      body: `${product.groupName} hat ein neues Produkt`,
      url: `/products/${product.id}`,
    });
  }
}
```

## Acceptance

- [ ] `productService.create` triggert Notifications
- [ ] Rate-Limit: max 1 pro Group pro User pro 24h
- [ ] User-Setting zum Deaktivieren
- [ ] Web-Push mit Deep-Link
- [ ] In-App-Notification in Notification-Center
- [ ] Tests grün
