# Welle 2 Plan 09: E-Mail-Templates (10 Templates)

> **Status:** NEU (2026-07-23) | **Repo:** wirtschaft-server + wirtschaft-shared | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/welle-2/README.md`
> **Muss-vor-Launch** (Top-5-Liste aus Spec-Pack-Audit)
> **Baut auf:** Welle 2 Plan 07 (notifications) — `emailService` mit SMTP ist da, fehlen nur Templates

## Goal

10 produktionsreife E-Mail-Templates mit i18n (de + en), Mobile-Responsive, MJML-Compiler-Pipeline, alle getriggert durch Domain-Events. SMTP-Versand läuft schon (Welle 2 Plan 07), diese Templates sind die Content-Schicht.

## Architektur

```
packages/shared/email-templates/   # Cross-Repo (wirtschaft-shared)
├── src/
│   ├── templates/                  # 10 MJML-Templates
│   │   ├── welcome.mjml
│   │   ├── verify-email.mjml
│   │   ├── beta-confirmation.mjml
│   │   ├── password-reset.mjml
│   │   ├── order-confirmation.mjml
│   │   ├── order-status-changed.mjml
│   │   ├── pickup-reminder.mjml
│   │   ├── producer-new-order.mjml
│   │   ├── producer-payout.mjml
│   │   └── newsletter-welcome.mjml
│   ├── i18n/
│   │   ├── de.json                 # Übersetzungen pro Template
│   │   └── en.json
│   ├── theme/                      # Brand-konsistente Styles
│   │   ├── variables.mjml
│   │   └── layout.mjml
│   ├── render.ts                   # MJML→HTML-Compiler + i18n-Substitution
│   └── index.ts
packages/server/src/notifications/
├── emailTemplates.ts               # Mapping Template-Slug → Renderer
└── sendEmail.ts                    # SMTP-Versand (existiert)
```

## Template-Liste (10 Templates)

| # | Slug | Trigger | Recipient | Variablen |
|---|------|---------|-----------|-----------|
| 1 | `welcome` | User registriert | new User | `name`, `verifyUrl` |
| 2 | `verify-email` | Registrierung abgeschlossen | new User | `name`, `verifyUrl` |
| 3 | `beta-confirmation` | Beta-Signup | Beta-Lead | `name`, `email` |
| 4 | `password-reset` | Reset angefordert | User | `name`, `resetUrl`, `expiresIn` |
| 5 | `order-confirmation` | Bestellung bezahlt | Consumer | `name`, `orderId`, `total`, `pickupLocation`, `pickupSlot` |
| 6 | `order-status-changed` | Order-State-Transition | Consumer oder Producer | `name`, `orderId`, `newStatus`, `oldStatus` |
| 7 | `pickup-reminder` | 24h vor Pickup-Slot | Consumer | `name`, `orderId`, `pickupLocation`, `pickupTime` |
| 8 | `producer-new-order` | Neue Bestellung | Producer | `producerName`, `orderId`, `items[]`, `total` |
| 9 | `producer-payout` | Payout ausgeführt | Producer | `producerName`, `amount`, `payoutId`, `iban` |
| 10 | `newsletter-welcome` | Newsletter-Subscribe | Subscriber | `name?`, `confirmUrl` |

## Task 1: Email-Theme + Layout (Basis)

**Files:**
- Create: `packages/shared/email-templates/src/theme/variables.mjml`
- Create: `packages/shared/email-templates/src/theme/layout.mjml`

**variables.mjml:**
```mjml
<mj-attributes>
  <mj-all font-family="Inter, system-ui, sans-serif" />
  <mj-text font-size="16px" line-height="1.5" color="#1B1B19" />
  <mj-button background-color="#347356" color="white" border-radius="8px" font-weight="600" />
</mj-attributes>
```

**layout.mjml (Wrapper):**
```mjml
<mjml>
  <mj-head>
    <mj-title>{{subject}}</mj-title>
    <mj-preview>{{previewText}}</mj-preview>
    <mj-raw>
      <meta name="color-scheme" content="light" />
      <meta name="supported-color-schemes" content="light" />
    </mj-raw>
  </mj-head>
  <mj-body background-color="#FDFCF7" width="600px">
    <mj-section>
      <mj-column>
        <mj-image src="https://wirtschaft.de/logo.png" alt="WIRtschaft" width="120" align="left" />
      </mj-column>
    </mj-section>
    <mj-section background-color="white" padding="32px 24px" border-radius="8px">
      <mj-column>
        {{{content}}}  <!-- Template-spezifischer Content -->
      </mj-column>
    </mj-section>
    <mj-section>
      <mj-column>
        <mj-text font-size="12px" color="#767971" align="center">
          WIRtschaft GmbH · Musterstraße 1 · 12345 Musterstadt
        </mj-text>
        <mj-text font-size="12px" color="#767971" align="center">
          <a href="{{unsubscribeUrl}}" style="color: #767971;">Abmelden</a> · 
          <a href="https://wirtschaft.de/imprint" style="color: #767971;">Impressum</a> · 
          <a href="https://wirtschaft.de/privacy" style="color: #767971;">Datenschutz</a>
        </mj-text>
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>
```

**Tests:**
- Layout kompiliert zu valide HTML
- Subject + Preview-Text werden in `<head>` korrekt gesetzt
- Footer-Links verweisen auf korrekte URLs
- Mobile-responsive (test mit Litmus-Pattern oder manuell mit media-queries)

## Task 2: Welcome + Verify-Email + Password-Reset (3 Auth-Templates)

**Files:**
- Create: `packages/shared/email-templates/src/templates/welcome.mjml`
- Create: `packages/shared/email-templates/src/templates/verify-email.mjml`
- Create: `packages/shared/email-templates/src/templates/password-reset.mjml`
- Create: `packages/shared/email-templates/src/i18n/de.json` (Sub-Namespace `auth`)
- Create: `packages/shared/email-templates/src/i18n/en.json`

**welcome.mjml (Skizze):**
```mjml
<mj-section>
  <mj-column>
    <mj-text font-size="24px" font-weight="700">
      {{t.greeting}}, {{name}}! 👋
    </mj-text>
    <mj-text>
      {{t.intro}}
    </mj-text>
    <mj-text>
      {{t.nextStep}}
    </mj-text>
    <mj-button href="{{verifyUrl}}" padding-top="16px">
      {{t.ctaVerify}}
    </mj-button>
    <mj-text font-size="14px" color="#767971" padding-top="24px">
      {{t.helpText}}
    </mj-text>
  </mj-column>
</mj-section>
```

**i18n/de.json (Sub-Section `welcome`):**
```json
{
  "welcome": {
    "subject": "Willkommen bei WIRtschaft, {{name}}!",
    "preview": "Bestätige deine E-Mail, um loszulegen.",
    "greeting": "Hallo",
    "intro": "Schön, dass du bei WIRtschaft bist. Wir verbinden lokale Produzenten mit Verbrauchern in deiner Region.",
    "nextStep": "Bitte bestätige deine E-Mail-Adresse, um dein Konto zu aktivieren:",
    "ctaVerify": "E-Mail bestätigen",
    "helpText": "Falls der Button nicht funktioniert, kopiere diesen Link in deinen Browser: {{verifyUrl}}"
  }
}
```

**Tests:**
- Template kompiliert mit allen Variablen ersetzt
- Subject + Preview-Text korrekt
- Button-URL enthält verifyUrl
- i18n-Switch (de/en) rendert korrekte Strings
- Variables-Validation: alle `{{var}}`-Platzhalter haben Werte (sonst Build-Error)

## Task 3: Beta-Confirmation + Newsletter-Welcome (2 Marketing-Templates)

**Files:**
- Create: `packages/shared/email-templates/src/templates/beta-confirmation.mjml`
- Create: `packages/shared/email-templates/src/templates/newsletter-welcome.mjml`

**beta-confirmation.mjml:**
- Bestätigung der Beta-Anmeldung
- Erwartete Timeline ("Beta startet Q3 2026")
- Optional: Referral-Link
- Footer: "Du erhältst diese Mail, weil du dich auf wirtschaft.de für die Beta beworben hast."

## Task 4: Order-Templates (4 Templates: Confirmation, Status, Pickup, Producer)

**Files:**
- Create: `packages/shared/email-templates/src/templates/order-confirmation.mjml`
- Create: `packages/shared/email-templates/src/templates/order-status-changed.mjml`
- Create: `packages/shared/email-templates/src/templates/pickup-reminder.mjml`
- Create: `packages/shared/email-templates/src/templates/producer-new-order.mjml`

**order-confirmation.mjml (Skizze mit Order-Items-Loop):**
```mjml
<mj-section>
  <mj-column>
    <mj-text font-size="24px" font-weight="700">
      {{t.thanks}}, {{name}}!
    </mj-text>
    <mj-text>
      {{t.intro}} <strong>#{{orderId}}</strong> {{t.received}}.
    </mj-text>
  </mj-column>
</mj-section>

<mj-section padding-top="16px">
  <mj-column>
    <mj-text font-weight="600">{{t.items}}:</mj-text>
    {{#each items}}
    <mj-text>
      {{quantity}}× {{name}} — {{price}} €
    </mj-text>
    {{/each}}
  </mj-column>
</mj-section>

<mj-section background-color="#FDFCF7" padding="16px" border-radius="8px">
  <mj-column>
    <mj-text font-weight="600">
      {{t.total}}: {{total}} €
    </mj-text>
  </mj-column>
</mj-section>

<mj-section padding-top="16px">
  <mj-column>
    <mj-text font-weight="600">{{t.pickup}}:</mj-text>
    <mj-text>{{pickupLocation.name}}</mj-text>
    <mj-text>{{pickupLocation.address}}</mj-text>
    <mj-text>{{pickupSlot.date}} · {{pickupSlot.time}}</mj-text>
  </mj-column>
</mj-section>
```

**pickup-reminder.mjml (CRON-Trigger):**
- Wird 24h vor Pickup-Slot automatisch versendet
- Worker: `wirtschaft-pickup-reminder` (NEU, ergänzt Welle 3 Plan 02)
- Link zur Order-Detail-Page

**producer-new-order.mjml:**
- Andere Zielgruppe (Producer statt Consumer)
- Producer-spezifische Aktionen: "Bestellung bestätigen", "Verpacken"
- Items mit Allergenen + Special-Instructions

## Task 5: Producer-Payout-Template

**Files:**
- Create: `packages/shared/email-templates/src/templates/producer-payout.mjml`

**producer-payout.mjml:**
- Auszahlungs-Betrag
- IBAN (gekürzt: DE89 **** **** **** 1234)
- Payout-Referenz
- Link zum Producer-Dashboard (Sales-Statistik)

## Task 6: Render-Pipeline (MJML→HTML + i18n + Variables)

**Files:**
- Create: `packages/shared/email-templates/src/render.ts`
- Create: `packages/shared/email-templates/src/index.ts`

**render.ts:**
```typescript
import mjml2html from 'mjml';
import Handlebars from 'handlebars';
import de from './i18n/de.json';
import en from './i18n/en.json';
import layoutMjml from './theme/layout.mjml?raw';
import welcomeMjml from './templates/welcome.mjml?raw';
import verifyEmailMjml from './templates/verify-email.mjml?raw';
// ... weitere Imports

type TemplateSlug =
  | 'welcome' | 'verify-email' | 'beta-confirmation' | 'password-reset'
  | 'order-confirmation' | 'order-status-changed' | 'pickup-reminder'
  | 'producer-new-order' | 'producer-payout' | 'newsletter-welcome';

type Language = 'de' | 'en';

interface RenderOptions {
  slug: TemplateSlug;
  language: Language;
  variables: Record<string, any>;
}

export function renderEmail({ slug, language, variables }: RenderOptions): { subject: string; html: string; text: string } {
  const translations = language === 'de' ? de : en;
  const translationsForTemplate = translations[slug];

  if (!translationsForTemplate) {
    throw new Error(`No translations for template ${slug} in language ${language}`);
  }

  // 1. i18n-Strings via Handlebars-Substitution (z.B. {{t.greeting}})
  const i18nVars = { t: translationsForTemplate, ...variables };

  // 2. Content-Template (welcome, verify-email, ...) mit i18n-Vars rendern
  const contentMjml = getTemplateMjml(slug);
  const contentCompiled = Handlebars.compile(contentMjml);
  const contentRendered = contentCompiled(i18nVars);

  // 3. In Layout wrappen
  const layoutCompiled = Handlebars.compile(layoutMjml);
  const fullMjml = layoutCompiled({ ...i18nVars, content: contentRendered });

  // 4. MJML → HTML
  const { html, errors } = mjml2html(fullMjml, { validationLevel: 'strict' });
  if (errors.length > 0) {
    throw new Error(`MJML validation failed: ${JSON.stringify(errors)}`);
  }

  // 5. Plain-Text-Version extrahieren (für Email-Clients ohne HTML)
  const text = extractTextFromMjml(contentRendered);

  return {
    subject: i18nVars.t.subject,
    html,
    text,
  };
}

function getTemplateMjml(slug: TemplateSlug): string {
  const map: Record<TemplateSlug, string> = {
    'welcome': welcomeMjml,
    'verify-email': verifyEmailMjml,
    'beta-confirmation': betaConfirmationMjml,
    'password-reset': passwordResetMjml,
    'order-confirmation': orderConfirmationMjml,
    'order-status-changed': orderStatusChangedMjml,
    'pickup-reminder': pickupReminderMjml,
    'producer-new-order': producerNewOrderMjml,
    'producer-payout': producerPayoutMjml,
    'newsletter-welcome': newsletterWelcomeMjml,
  };
  return map[slug];
}

function extractTextFromMjml(mjml: string): string {
  // Simple HTML-Strip für Plain-Text-Version
  return mjml
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
```

**Tests:**
- renderEmail() mit allen 10 Templates × 2 Sprachen = 20 Snapshots
- Variables-Feedback: fehlende Variables → klare Error-Message
- i18n-Switches korrekt
- MJML-Validation-Errors werden geworfen
- Plain-Text-Version wird korrekt extrahiert

## Task 7: Worker-Integration (Trigger-Punkte)

**Files:**
- Modify: `packages/server/src/notifications/emailTemplates.ts`
- Modify: `packages/server/src/notifications/sendEmail.ts`

**emailTemplates.ts (Mapping Domain-Events → Template-Slug):**
```typescript
import { renderEmail } from '@wirtschaft/email-templates';

export const EMAIL_TEMPLATES = {
  UserRegistered: { slug: 'welcome' as const, languageFrom: (user) => user.language || 'de' },
  EmailVerificationRequested: { slug: 'verify-email' as const, languageFrom: (user) => user.language || 'de' },
  BetaSignupReceived: { slug: 'beta-confirmation' as const, languageFrom: () => 'de' },
  PasswordResetRequested: { slug: 'password-reset' as const, languageFrom: (user) => user.language || 'de' },
  OrderPaid: { slug: 'order-confirmation' as const, languageFrom: (order) => order.consumer.language || 'de' },
  OrderStateChanged: { slug: 'order-status-changed' as const, languageFrom: (order) => order.consumer.language || 'de' },
  PickupReminderDue: { slug: 'pickup-reminder' as const, languageFrom: (order) => order.consumer.language || 'de' },
  ProducerOrderReceived: { slug: 'producer-new-order' as const, languageFrom: (order) => order.producer.language || 'de' },
  PayoutExecuted: { slug: 'producer-payout' as const, languageFrom: (producer) => producer.language || 'de' },
  NewsletterSubscribed: { slug: 'newsletter-welcome' as const, languageFrom: () => 'de' },
};

export async function sendTemplatedEmail(event: keyof typeof EMAIL_TEMPLATES, data: any, recipient: { email: string; language: 'de' | 'en' }) {
  const template = EMAIL_TEMPLATES[event];
  const { subject, html, text } = renderEmail({
    slug: template.slug,
    language: recipient.language,
    variables: data,
  });

  await sendEmail({
    to: recipient.email,
    subject,
    html,
    text,
  });
}
```

**Trigger-Punkte (in Domain-Services):**
- `authService.register()` → `sendTemplatedEmail('UserRegistered', ...)`
- `authService.requestPasswordReset()` → `sendTemplatedEmail('PasswordResetRequested', ...)`
- `orderService.markPaid(orderId)` → `sendTemplatedEmail('OrderPaid', ...)`
- `orderService.changeState(orderId, newState)` → `sendTemplatedEmail('OrderStateChanged', ...)`
- `worker: wirtschaft-pickup-reminder` (cron hourly) → `sendTemplatedEmail('PickupReminderDue', ...)`
- `payoutService.executePayout()` → `sendTemplatedEmail('PayoutExecuted', ...)`

**Tests:**
- Domain-Event → Template-Mapping korrekt
- Idempotenz: gleiche OrderPaid-Event nicht doppelt gemailt
- Fallback auf 'de' wenn User-Language unbekannt

## Definition of Done

- [ ] 10 E-Mail-Templates als MJML (welcome, verify-email, beta-confirmation, password-reset, order-confirmation, order-status-changed, pickup-reminder, producer-new-order, producer-payout, newsletter-welcome)
- [ ] i18n für alle 10 Templates (de + en)
- [ ] Render-Pipeline: MJML → HTML + i18n + Variables
- [ ] Plain-Text-Fallback pro Template
- [ ] Worker-Integration: 9 Domain-Trigger-Punkte (außer newsletter-welcome)
- [ ] Cron-Worker `wirtschaft-pickup-reminder` (NEU, ergänzt Welle 3 Plan 02)
- [ ] Mobile-responsive (Test mit 320px-Viewport)
- [ ] Tests: ≥ 80% Coverage, Snapshot-Tests für alle 10 × 2 = 20 Renderings
- [ ] All Quality-Gates PASSED

## Notes

- MJML-Wahl statt React-Email: Mature, große Community, viele Open-Source-Templates
- 10 Templates decken alle User-Journeys ab: Auth, Marketing, Order-Lifecycle, Producer, Payout
- Plain-Text-Version ist Pflicht (viele Email-Clients rendern kein HTML, GMail-Promo-Tabs)
- i18n-Vorbereitung: 'de' Default, 'en' getestet, weitere Sprachen (pl, ru) easy nachrüstbar
