# Welle 11 Plan 04: Email-Templates (MJML + i18n)

> **Status:** Draft → Ready (fleshing out 2026-08-25)
> **Aufwand:** 1.5 Tage (nach W11-5 fertig)
> **Spec:** 11-4 Email + Marketing Polish
> **Reihenfolge:** **Nach** W11-5 (Newsletter-Infrastructure baut darauf auf)

## Goal

10 transaktionale Email-Templates als MJML (responsive HTML), i18n de+en, mit Preview-Endpoint. Vervollständigt die Email-Konversion und ermöglicht sauberen DSGVO-konformen Marketing-Funnel.

## Bestehend (zu nutzen)

- `emailService` mit `sendEmail()` (Resend Production, Pino Dev) — erweitern um Template-API
- `newsletterService` (kommt in W11-5) — nutzt `newsletter.mjml` zum Senden der Verify-Email
- `mjml` package (Welle 11 spec hat es bereits als Dep geplant)

## Was fehlt

### Dependencies

```bash
pnpm add mjml html-to-text  # apps/server
```

- `mjml` (~5MB) — MJML → HTML-Compiler
- `html-to-text` — Plaintext-Variante (Email-Clients ohne HTML-Support)

### Template-Verzeichnis

```
apps/server/src/emails/
  templates/
    de/
      welcome.mjml
      verify-email.mjml
      password-reset.mjml
      order-received.mjml
      order-confirmed.mjml
      order-shipped.mjml
      order-completed.mjml
      review-request.mjml
      beta-invite.mjml
      newsletter.mjml
      newsletter-verify.mjml    (NEU für W11-5 Verify-Flow)
      newsletter-welcome.mjml   (NEU nach Verify)
    en/
      (10 + 2 = 12 .mjml Files, identische Namen)
  partials/
    header.mjml        (Logo + Brand-Color, konditional forest/emerald/dorflife)
    footer.mjml        (Impressum + Unsubscribe + Datenschutz)
    button.mjml        (CTA-Button mit Variable)
  render.ts            (MJML → HTML + Text + Subject)
  loader.ts            (Template + Locale auflösen, cache)
  variables.ts         (Variable-Substitution, handlebars-light)
```

### Template-Liste (12 statt 10, inkl. Newsletter-Trio aus W11-5)

| # | ID | Trigger | Empfänger | Subject (de) |
|---|---|---|---|---|
| 1 | `welcome` | User-Registrierung | Consumer/Producer/Muni | "Willkommen bei WIRtschaft, {{firstName}}!" |
| 2 | `verify-email` | Nach Registrierung | User | "Bestätige deine Email-Adresse" |
| 3 | `password-reset` | Reset-Request | User | "Passwort zurücksetzen" |
| 4 | `order-received` | Order.Status = NEW | Consumer | "Bestellung #{{orderNumber}} eingegangen" |
| 5 | `order-confirmed` | Order.Status = CONFIRMED | Consumer | "Bestellung #{{orderNumber}} bestätigt" |
| 6 | `order-shipped` | Order.Status = SHIPPED | Consumer | "Deine Bestellung #{{orderNumber}} ist unterwegs" |
| 7 | `order-completed` | Order.Status = COMPLETED | Consumer | "Bestellung #{{orderNumber}} abgeschlossen" |
| 8 | `review-request` | 7 Tage nach COMPLETED | Consumer | "Wie war deine Bestellung? Review abgeben" |
| 9 | `beta-invite` | Beta-Signup bestätigt | Interessent | "Du bist auf der Beta-Liste" |
| 10 | `newsletter` | Manueller Versand | Alle VERIFIED Newsletter | (variabel) |
| 11 | `newsletter-verify` | POST /subscribe | Newsletter-Subscriber | "Bestätige dein Newsletter-Abo" |
| 12 | `newsletter-welcome` | Verify-Confirm | Newsletter-Subscriber | "Willkommen beim Newsletter" |

### Engine-API (apps/server/src/emails/render.ts)

```typescript
import mjml2html from 'mjml';
import { htmlToText } from 'html-to-text';
import { loadTemplate, interpolate } from './loader';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
  previewText: string;  // für Inbox-Preview
}

export function renderTemplate(
  templateId: TemplateId,
  locale: 'de' | 'en',
  vars: Record<string, unknown>
): RenderedEmail;

export function compileMjml(mjmlSource: string): { html: string; errors: MjmlError[] };
```

### Cache

- Compiled HTML pro Template+Locale: In-Memory `Map`, key = `${templateId}.${locale}`
- Pre-warm bei Server-Start (compile alle Templates einmalig)
- Invalidation: kein (Templates sind statisch, App-Restart bei Änderung)

### Preview-Endpoint (Dev only)

`GET /dev/email-preview/:templateId?locale=de&vars[email]=foo@bar&vars[firstName]=Test`

- 404 in Production (`if (env.NODE_ENV === 'production') return 404`)
- Inline-Render der HTML-Version (iframe-safe)
- Sidebar mit Template-Liste + Locale-Switcher + Variable-Form
- Query-Params: `?vars[key]=value` werden in Template substituiert

### Hookup in emailService

```typescript
// apps/server/src/lib/email.ts (erweitert)
export async function sendTemplate(
  templateId: TemplateId,
  locale: 'de' | 'en',
  to: string,
  vars: Record<string, unknown>
): Promise<{ messageId: string }> {
  const rendered = renderTemplate(templateId, locale, vars);
  return sendEmail({
    to,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  });
}
```

## Implementation-Reihenfolge

1. `pnpm add mjml html-to-text` in apps/server
2. `apps/server/src/emails/` Verzeichnis + 12 .mjml Files (de + en) + 3 Partials
3. `render.ts` (compileMjml, renderTemplate)
4. `loader.ts` (loadTemplate, interpolate, cache)
5. `variables.ts` (handlebars-light: `{{varName}}`, `{{#if cond}}...{{/if}}`)
6. Hookup in `emailService.sendTemplate()`
7. 4 bestehende Order-Trigger (`newOrder`, `paymentReceived`, `paymentFailed`, `orderShipped`) auf `sendTemplate` umstellen
8. Preview-Endpoint (`/dev/email-preview/:templateId`)
9. Tests + i18n-Coverage

## Brand-Awareness

Templates nutzen `{{brand}}` Variable:
- `forest` (default, grün `#347356`)
- `emerald` (sekundär, dunkler)
- `dorflife` (Pivot-Brand, lila)

Header-Partial lädt Logo + Brand-Color konditional.

## Performance

- Compile-Time pro Template: < 50ms (mjml-Cache, no-op in Production)
- Bundle-Size: mjml ist ~5MB, bleibt Server-only (nicht in Webapp)
- Pre-warm: 24 Templates × <50ms = < 1.2s beim Server-Start (akzeptabel)

## Acceptance

- [ ] `pnpm add mjml html-to-text` in apps/server, lockfile aktualisiert
- [ ] 12 .mjml Files in `de/` + 12 in `en/`, alle validieren (`mjml --validate`)
- [ ] 3 Partials (header, footer, button) DRY-nutzend
- [ ] `renderTemplate()` mit Type-Safety (`TemplateId` enum in `@wirtschaft/shared`)
- [ ] `emailService.sendTemplate()` API funktioniert mit allen 12 IDs
- [ ] 4 bestehende Order-Trigger migriert (Plaintext-Variante bleibt als Fallback)
- [ ] Preview-Endpoint `GET /dev/email-preview/:templateId` mit 12 IDs testbar
- [ ] 404 in Production für Preview-Endpoint
- [ ] Brand-Aware (forest/emerald/dorflife)
- [ ] Responsive (mobile-tested via MJML-Validation + manueller Test)
- [ ] Subject + PreviewText korrekt extrahiert
- [ ] i18n: alle Texte in `de/` UND `en/`, kein hardcoded String
- [ ] Compile-Time < 50ms/Template (mit Cache)
- [ ] Unit-Tests: `render.test.ts` (≥ 8 Cases), `loader.test.ts` (≥ 4 Cases)
- [ ] Integration-Test: `emailService.test.ts` mit Mock-Resend
- [ ] Lint clean, Typecheck clean, Build green

## Open Questions

- Soll `mjml` in Production-Build inkludiert sein oder als separate dev-Dep? → **fix:** regular dep (Render braucht's)
- Preview-Endpoint-Auth? → **fix:** dev-only, in Production 404, kein Auth nötig
- Spam-Protection (SPF/DKIM/DMARC) ist Hosting-Sache (Resend handles das) — keine Code-Änderung
