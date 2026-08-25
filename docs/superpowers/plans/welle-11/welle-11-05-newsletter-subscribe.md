# Welle 11 Plan 05: Newsletter-Subscribe-UI + Backend

> **Status:** Draft → Ready (fleshing out 2026-08-25)
> **Aufwand:** 0.5 Tage
> **Spec:** 11-5 Email + Marketing Polish
> **Reihenfolge:** **Zuerst** (W11-5), dann W11-4 (Email-Templates bauen darauf auf)

## Goal

Newsletter-Subscribe-Form (Hero-CTA + Footer) + Backend-Endpoint mit Double-Opt-In. Ermöglicht Pre-Launch-Marketing ohne User-Account.

## Bestehend (zu nutzen)

- `betaSignup` (Welle 6) — analoge Funktionalität, Pattern übernehmen
- `emailService.sendTemplate()` (kommt in W11-4) — nutzt `newsletter.mjml`
- `pino`-Logger für Dev-Mode (Email-Log statt Versand)
- `PlausibleEvent` (W11-6, ✅ done) für `newsletter_subscribed` Event
- `rateLimiter` (apps/server/src/middleware/rate-limit.ts) — 5/min per IP

## Was fehlt

### Schema (Migration 0023 — `apps/server/migrations/0023_newsletter_subscribers.sql`)

```sql
CREATE TABLE wirtschaft2.newsletter_subscribers (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  locale VARCHAR(5) NOT NULL DEFAULT 'de',
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',  -- PENDING, VERIFIED, UNSUBSCRIBED
  verify_token VARCHAR(64) NOT NULL,
  verified_at TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ,
  source VARCHAR(50),  -- hero, footer, beta-page
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_newsletter_status ON wirtschaft2.newsletter_subscribers(status);
CREATE INDEX idx_newsletter_email ON wirtschaft2.newsletter_subscribers(email);
```

### Backend-Endpoints (apps/server/src/modules/newsletter/)

| Datei | Inhalt |
|---|---|
| `newsletterService.ts` | `subscribe`, `verify`, `unsubscribe`, `isSubscribed` (Zod-validated) |
| `newsletterRouter.ts` | 3 Routes (POST /subscribe, GET /verify, GET /unsubscribe) |
| `newsletter.errors.ts` | `ALREADY_SUBSCRIBED`, `INVALID_TOKEN`, `RATE_LIMITED` |
| `__tests__/newsletterService.test.ts` | Unit-Tests |
| `__tests__/newsletterRouter.test.ts` | E2E mit DB |

### Routes (apps/server/src/routes/)

- `POST /api/newsletter/subscribe` — body: `{ email, locale, source }` → 200 OK
- `GET /api/newsletter/verify?token=...` — 302 → `/newsletter-verified?email=...`
- `GET /api/newsletter/unsubscribe?token=...` — 302 → `/newsletter-unsubscribed`

### Frontend

| Datei | Inhalt |
|---|---|
| `apps/webapp/src/components/marketing/NewsletterForm.tsx` | Email-Input + Subscribe-Button + Success/Error-States |
| `apps/webapp/src/pages/public/NewsletterVerified.tsx` | Bestätigungs-Landing |
| `apps/webapp/src/pages/public/NewsletterUnsubscribed.tsx` | Abmeldungs-Landing |
| `__tests__/NewsletterForm.test.tsx` | Component-Tests |

### Hookup in Landing

- `LandingPage.tsx`: `<NewsletterForm source="hero" />` in Hero-CTA-Section
- `SiteFooter.tsx`: `<NewsletterForm source="footer" />` über den Links
- Router: `/newsletter-verified` und `/newsletter-unsubscribed` Routes hinzufügen

## Implementation-Reihenfolge

1. Migration 0023 (idempotent, tracked in `__migrations`)
2. `newsletterService.ts` + Tests (TDD: red → green)
3. `newsletterRouter.ts` + Zod-Schema (POST/GET/GET) + Rate-Limit
4. `app.ts`: Router mounten unter `/api/newsletter/*`
5. Frontend `NewsletterForm` Component + Tests
6. Hookup in `LandingPage` + `SiteFooter`
7. `NewsletterVerified` + `NewsletterUnsubscribed` Pages + Routes
8. Plausible-Event in Form
9. E2E-Test (Playwright optional)

## Rate-Limit

- 5 Requests/Minute/IP auf `POST /api/newsletter/subscribe`
- Honeypot-Feld (`<input name="website" hidden>`) — wenn gefüllt → 200 (silent reject, kein DB-Write, kein Email)
- Optional: reCAPTCHA v3 für Production (Verschiebung auf Welle 14 möglich)

## DSGVO

- Double-Opt-In: Subscribe-Email enthält Verify-Link, erst nach Klick → Status=VERIFIED
- Email enthält Impressum + Datenschutz-Hinweis
- Unsubscribe-Link in jeder Email (Footer)
- 30-Tage-Retention für PENDING-Subscribers (cleanup-Worker)
- 90-Tage-Retention für UNSUBSCRIBED (danach Hard-Delete via DSGVO-Job)

## Acceptance

- [ ] Migration 0023 idempotent + testet auf Schema
- [ ] `POST /api/newsletter/subscribe` mit Zod-Validation, Rate-Limit, Honeypot
- [ ] `GET /api/newsletter/verify?token=...` setzt Status auf VERIFIED
- [ ] `GET /api/newsletter/unsubscribe?token=...` setzt Status auf UNSUBSCRIBED
- [ ] Verify-Email wird via `emailService` versendet (oder geloggt in Dev)
- [ ] Plausible-Event `newsletter_subscribed` feuert bei Success
- [ ] Frontend-Form mit Inline-Validation (Email-Format)
- [ ] Success-State: "Bitte bestätige deine Email"
- [ ] Error-States: ALREADY_SUBSCRIBED, INVALID_EMAIL, RATE_LIMITED
- [ ] NewsletterForm in Hero + Footer der Landing
- [ ] `/newsletter-verified` + `/newsletter-unsubscribed` Pages
- [ ] Unit-Tests: `newsletterService.test.ts` (≥ 6 Cases)
- [ ] E2E-Tests: `newsletterRouter.test.ts` (Subscribe → Verify → Check-Status)
- [ ] DSGVO-Cleanup-Worker (Welle-12-Backlog → kann W13-2 sein)
- [ ] Lint clean, Typecheck clean, Build green

## Open Questions

- reCAPTCHA-Integration in dieser Welle oder W14? → **Empfehlung**: W14 (DSGVO-Bedenken bei reCAPTCHA in DE)
- Cleanup-Worker-Intervall (30d PENDING, 90d UNSUBSCRIBED) — **fix:** täglich via BullMQ
- Welcome-Email nach Verify oder direkt? → **fix:** Welcome-Email via `newsletter.mjml` (kommt in W11-4)
