# Welle 11 Plan 05: Newsletter-Subscribe-UI + Backend

> **Status:** Draft
> **Aufwand:** 0.5 Tage
> **Spec:** 11-5 Email + Marketing Polish

## Goal

Newsletter-Subscribe-Form (Hero-CTA + Footer) + Backend-Endpoint mit Double-Opt-In.

## Bestehend

- `betaSignup` (Welle 6) — analoge Funktionalität
- Plausible-Tracking (Welle 6)

## Was fehlt

- Tabelle `newsletter_subscribers` (id, email, locale, status, verifyToken, verifiedAt, createdAt)
- Backend: `POST /api/newsletter/subscribe` mit Zod + Rate-Limit
- Backend: `GET /api/newsletter/verify?token=...` für Double-Opt-In
- Frontend: NewsletterForm in Hero + Footer

## Schema (Migration 0023)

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
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_newsletter_status ON wirtschaft2.newsletter_subscribers(status);
```

## Backend

```typescript
// modules/newsletter/newsletterService.ts
export const newsletterService = {
  async subscribe(email: string, locale: 'de' | 'en', source: string) {
    // 1. Zod-validate
    // 2. Rate-Limit (5/min per IP)
    // 3. Insert or update existing
    // 4. Send verification email
    // 5. Plausible event
  },
  
  async verify(token: string) {
    // Mark VERIFIED, return success
  },
  
  async unsubscribe(token: string) {
    // Mark UNSUBSCRIBED
  },
};
```

## Frontend

- `NewsletterForm` Component (Hero + Footer der Landing)
- Inline-Validation
- Success-State: "Bitte bestätige deine Email"
- Error-State: "Diese Email ist bereits angemeldet"

## Acceptance

- [ ] Migration 0023 idempotent
- [ ] `POST /api/newsletter/subscribe` validiert + rate-limited
- [ ] Verification-Email via Resend
- [ ] Verify-Endpoint funktioniert
- [ ] Plausible-Event `newsletter_subscribed`
- [ ] UI-Form mit Validation
- [ ] Tests grün
