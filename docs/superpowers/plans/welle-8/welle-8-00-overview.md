# Welle 8 Plan 00: Overview — Social + Messaging + Engagement

> **Erstellt:** 2026-07-24
> **Status:** Draft
> **Geschätzt:** 3-4 Tage

## Ziel

Welle 7 bringt die MVP-Commerce-Features. Welle 8 bringt **Social Layer** + **Engagement** — das, was aus Usern loyale Plattform-Nutzer macht.

## Sub-Plans

| # | Plan | Inhalt | Schätzung |
|---|------|--------|-----------|
| 8-01 | Messages-UI | Messages-Page + Thread-View (Polling 10s) + WS-Vorbereitung | 1 Tag |
| 8-02 | In-App-Notification-Center | Bell-Icon, Notification-Liste, Read/Unread | 1 Tag |
| 8-03 | Invite-Awards | Referral-Links + Invite-Bonus für Consumer | 0.5 Tage |
| 8-04 | Social Sharing | Share-Buttons (WhatsApp, Email) für Groups + Products | 0.5 Tage |

## Architektur

### Message-Architektur (Welle 8-01)

Das Schema existiert bereits (Migration 0008: `message_threads` + `messages`). Nur die UI fehlt.

```
User A  ──send──▶  MessageThread  ──receive──▶  User B
                          │
                    last_message_at
                    unread_count_a / unread_count_b
```

**Frontend:**
- `/messages` — Thread-Liste (Sort: latest)
- `/messages/:threadId` — Chat-View
- Polling alle 10s (WebSocket kommt später)
- Unread-Badge auf Bell-Icon

### Notification-Center (Welle 8-02)

Notifications werden durch **Order-Events** (bestellen, bestätigen, abholen) + **Messages** (neue Nachricht) ausgelöst.

```
notification_types:
  - order_confirmed   (Consumer)
  - order_ready       (Consumer)
  - order_completed   (Consumer + Producer)
  - order_canceled    (Consumer)
  - payment_failed    (Consumer)
  - new_message       (Consumer + Producer)
  - new_order         (Producer)
```

### Invite-Awards (Welle 8-03)

- Jeder User bekommt einen eindeutigen Invite-Code
- Code eingeben beim Onboarding
- Bonus: 5€ Gutschein bei erster Bestellung
-Tracking: `referrer_id` auf users

## Deprecation-Hinweis

> Welle 4 DM.3 und DM.4 (`Messages-Page + WebSocket`) sind **deprecated** — stattdessen: Welle 8-01 (Messages-UI mit Polling) und Welle 8-02 (Notification-Center).
