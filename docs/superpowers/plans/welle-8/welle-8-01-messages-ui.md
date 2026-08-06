# Welle 8 Plan 01: Messages-UI

> **Status:** Draft
> **Aufwand:** 1 Tag
> **Spec:** Welle 8-01 Social + Messaging

## Goal

User können Direct-Messages lesen und schreiben. Polling-basiert (10s), WebSocket-Replacement ist #DM.4 (Welle 4 Teil 2, deprecated).

## Bestehend (Welle 4-Teil 2 / Welle 8-Teil 1)

- `messages` Schema (`message_threads` + `messages`)
- `messageService` (send, list, markRead)
- `messageRouter` (5 Routes: GET /threads, /:id/messages, /:id/read, DELETE /:id)
- 5 Tests (DB-touching, env-quirk-aware)

## Was fehlt

- Frontend: `MessagesPage` mit Thread-Liste
- Frontend: `ThreadView` mit Chat-Bubbles
- Polling-Logic (10s)
- Unread-Badge auf AppShell-Bell (kommt mit 8-02)
- Optimistic-Update beim Senden

## Implementation

```typescript
// pages/messages/MessagesPage.tsx
function MessagesPage() {
  const { data: threads } = useMessagesThreads();
  return (
    <div className="grid grid-cols-1 md:grid-cols-[300px_1fr]">
      <ThreadList threads={threads} />
      <Outlet /> {/* ThreadView oder EmptyState */}
    </div>
  );
}

// pages/messages/ThreadView.tsx
function ThreadView() {
  const { threadId } = useParams();
  const { data: messages } = useThreadMessages(threadId, { pollInterval: 10_000 });
  return <ChatBubbleList messages={messages} />;
}
```

## Acceptance

- [ ] `/messages` zeigt Thread-Liste sortiert nach `last_message_at DESC`
- [ ] Klick auf Thread → `/messages/:id` öffnet Chat
- [ ] Senden einer Message via POST → optimistic Insert + invalidate Query
- [ ] 10s-Polling holt neue Messages ohne Page-Reload
- [ ] Unread-Badge im Thread-List-Item
- [ ] Mobile: Stack-Layout statt Grid
- [ ] Tests grün
