# Welle 11 Plan 04: Email-Templates (MJML + i18n)

> **Status:** Draft
> **Aufwand:** 1.5 Tage
> **Spec:** 11-4 Email + Marketing Polish

## Goal

10 transaktionale Email-Templates als MJML (responsive HTML), i18n de+en, mit Preview-Endpoint.

## Bestehend (Welle 7)

- `emailService` mit `sendEmail()` (Resend Production, Pino Dev)
- 4 Order-Trigger (newOrder, paymentReceived, paymentFailed, orderShipped) mit Plaintext

## Was fehlt

- MJML-Compiler-Integration
- 10 Templates (siehe Liste unten)
- i18n-Loader (Locale aus User-Profile)
- HTML-Variante (responsive, brand-aware)
- Preview-Endpoint für Development
- Variable-Substitution-System (handlebars-style)

## Template-Liste

1. `welcome.mjml` — User-Registrierung
2. `verify-email.mjml` — Email-Verifikation
3. `password-reset.mjml` — Passwort-Reset-Link
4. `order-received.mjml` — Consumer: Bestellung eingegangen
5. `order-confirmed.mjml` — Consumer: Bestellung bestätigt
6. `order-shipped.mjml` — Consumer: Bestellung versendet
7. `order-completed.mjml` — Consumer: Bestellung abgeschlossen
8. `review-request.mjml` — Consumer: Bitte um Review nach COMPLETED
9. `beta-invite.mjml` — Beta-Signup-Confirmation
10. `newsletter.mjml` — Newsletter-Welcome

## Tech

```bash
pnpm add mjml  # ~5MB server-dep
```

## Implementation

```
apps/server/src/emails/
  templates/
    de/welcome.mjml
    en/welcome.mjml
    de/order-received.mjml
    ...
  render.ts        # MJML → HTML + Plaintext
  loader.ts        # Template + Locale auflösen
  preview.ts       # Dev-Preview-Endpoint
```

```typescript
// render.ts
import mjml2html from 'mjml';

export function renderTemplate(
  templateId: string,
  locale: 'de' | 'en',
  vars: Record<string, unknown>
): { subject: string; html: string; text: string } {
  const template = loadMjml(`${templateId}.${locale}`);
  const rendered = interpolate(template, vars);
  const { html } = mjml2html(rendered, { validationLevel: 'strict' });
  const text = htmlToText(html);
  const subject = extractSubject(rendered);
  return { subject, html, text };
}
```

## Preview-Endpoint (Dev only)

`GET /dev/email-preview/:templateId?locale=de&vars[email]=foo@bar`

- Dev-only (404 in Production)
- Inline-Render der HTML-Version
- Test mit Dummy-User

## Acceptance

- [ ] 10 Templates × 2 Locales = 20 MJML-Files kompiliert sauber
- [ ] `emailService.sendTemplate(id, locale, to, vars)` API
- [ ] Preview-Endpoint mit 10 Template-IDs testbar
- [ ] `< 50ms` Compile-Time pro Template
- [ ] Brand-Aware (Forest/Emerald/Dorflife Logo-URL)
- [ ] Responsive (mobile-tested via Litmus oder manuell)
- [ ] Tests grün
