# Welle 8 Plan 02: In-App-Notification-Center

> **Status:** Draft
> **Aufwand:** 1 Tag
> **Spec:** Welle 8-02 Social + Messaging

## Goal

Bell-Icon im AppShell mit Dropdown-Liste der ungelesenen Notifications. Klick → Detail-View oder Link.

## Bestehend

- `notifications` Schema + `notificationService` (Welle 8-02)
- Notification-Trigger in Order-State-Machine
- 4 Tests (DB-touching)

## Was fehlt

- `NotificationBell` Component im AppShell-Header
- `NotificationDropdown` (Liste, "Alle als gelesen" Button)
- `NotificationsPage` (Full-List mit Pagination)
- Polling alle 30s für neuen Unread-Count
- Plausible-Event `notification_viewed` (optional)

## Implementation

```typescript
// components/notifications/NotificationBell.tsx
function NotificationBell() {
  const { data: unread } = useUnreadCount({ pollInterval: 30_000 });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" data-testid="bell">
          <BellIcon />
          {unread > 0 && <Badge>{unread}</Badge>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <NotificationList />
        <DropdownMenuItem asChild>
          <Link to="/notifications">Alle anzeigen</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

## Acceptance

- [ ] Bell-Icon in AppShell sichtbar (alle Rollen)
- [ ] Unread-Counter aktualisiert alle 30s
- [ ] Klick auf Bell öffnet Dropdown mit max 10 neuesten Notifications
- [ ] Klick auf Notification → markRead + navigate(link)
- [ ] "Alle als gelesen" Button funktioniert
- [ ] Polling stoppt, wenn Tab inactive (Page Visibility API)
- [ ] Tests grün
