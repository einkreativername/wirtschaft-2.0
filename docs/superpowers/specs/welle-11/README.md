# Welle 11 Spec — Operations + Email-Polish + Engagement

> **Status:** Draft
> **Erstellt:** 2026-08-05

## Scope

Welle 10 hat die "Digital Dorflife" User-Administration komplettiert. Welle 11 erweitert in drei Dimensionen:

## A — Operations (Welle-10-Fortsetzung)

### 11-1 Edge-Node-Health-Dashboard
- Live-Status der registrierten Edge-Nodes
- Uptime-Statistik (24h, 7d, 30d)
- Heartbeat-Indikator (grün/gelb/rot, last-heartbeat vor X-Minuten)
- Filter nach Region + Type (LEAF/CLUSTER/MUNICIPAL)
- Admin-View + Municipal-View (eingeschränkt auf eigene Region)

### 11-2 Pilot-Region-Notifications
- Email an Pilot-Region-Contact wenn Status → ACTIVE
- Email an Admin wenn Status → ARCHIVED
- Audit-Log-Eintrag bei jedem Status-Wechsel (existiert bereits)

### 11-3 Audit-Log-Search-UI
- Filter: targetType, targetId, action, actorId, dateRange
- Pagination (default 50, max 200)
- Export als CSV (für DSGVO-Auskunft)
- Realtime-Update via WebSocket (existiert bereits)

## B — Email + Marketing Polish

### 11-4 Email-Templates (MJML)
- 10 Templates als MJML → HTML kompiliert
- i18n: Deutsch + Englisch (Locale aus User-Profile)
- Templates: Welcome, VerifyEmail, PasswordReset, OrderReceived, OrderConfirmed,
  OrderShipped, OrderCompleted, ReviewRequest, BetaInvite, Newsletter
- Server-Side-Render mit User-Context
- Preview-Endpoint `/email-preview/:templateId?locale=de&vars=...` für Development

### 11-5 Newsletter-Subscribe-UI
- Frontend-Form (Hero-CTA, Footer-Form)
- Backend-Endpoint `POST /api/newsletter/subscribe` mit Zod + Rate-Limit
- Double-Opt-In via Email (Verification-Link)
- Plausible-Event `newsletter_subscribed`

### 11-6 Plausible Custom Events UI
- Helper-Component `PlausibleEvent` für deklaratives Tracking
- Tracking für: `signup`, `login`, `first_order`, `review_created`, `product_favorited`,
  `newsletter_subscribed`, `beta_signup`, `admin_action`
- Admin-Dashboard: Top-Events der letzten 7/30 Tage (Plausible-API-Proxy)

## C — User-Engagement-Plus

### 11-7 Favorites-Notifications
- Wenn favoriter Group neues Produkt postet → Web-Push an User
- DB-Trigger: product.created → notification.fanout
- Rate-Limit: max 1 Push pro Group pro User pro Tag (kein Spam)
- Einstellung: in Profile deaktivierbar

### 11-8 Review-Helpful-Votes
- Neue Tabelle `review_helpful_votes` (reviewId, userId, createdAt)
- Endpoint: `POST /reviews/:id/helpful` toggle
- Anzeige: "12 von 18 fanden das hilfreich"
- Sort-Option: `helpful` (Anzahl helpful desc)

### 11-9 Producer-Group-Activity-Feed
- Neue Tabelle `activity_events` (groupId, type, payload, createdAt, visibility)
- Backend: `activityService.record()` (idempotent über dedupeKey)
- Frontend: GroupDashboard Tab "Aktivität" (chronologisch, infinite scroll)
- Realtime-WebSocket-Push
- Filter: type (product_created, review_received, order_received, milestone)

## Non-Goals

- Multi-Tenant-Isolation (Welle 12+)
- AI-Agent-Features (separates Welle 12-Track)
- Mobile-App-Push (nur Web-Push)

## Acceptance

- Alle 9 Sub-Plans implementiert + Tests
- Pilot-Region-Workflow E2E-getestet
- Email-Templates mit MJML-Compiler in < 50ms/Template
- WebSocket-Realtime-Updates für Activity-Feed
- Lighthouse-Score bleibt ≥ 90 (außer Preview-TTFB-Limit)
