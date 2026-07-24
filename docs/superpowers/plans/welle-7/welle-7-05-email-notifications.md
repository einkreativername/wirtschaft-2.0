# Welle 7 Plan 05: Email-Benachrichtigungen

> **Status:** Draft
> **Aufwand:** 1 Tag

## Goal

Transactionelle Emails bei wichtigen Order-Events. Provider: **Resend** (API-Key in `RESEND_API_KEY`), da DSGVO-konform mit deutscher Server-Location.

## Email-Templates

| Event | Empfänger | Betreff |
|-------|-----------|---------|
| Order CONFIRMED | Consumer | "Deine Bestellung #%order_id% ist bestätigt ✅" |
| Order READY | Consumer | "Deine Bestellung #%order_id% ist abholbereit! 📦" |
| Order COMPLETED | Consumer + Producer | "Bestellung #%order_id% abgeschlossen" |
| Order CANCELLED | Consumer | "Bestellung #%order_id% wurde storniert" |
| Payment FAILED | Consumer | "Zahlung für Bestellung #%order_id% fehlgeschlagen" |
| NEW_ORDER | Producer | "Neue Bestellung #%order_id% eingegangen! 🚀" |

## Resend-Integration

```typescript
// lib/email.ts
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

async function sendEmail(opts: SendEmailOptions) {
  if (process.env.NODE_ENV === 'production') {
    await resend.emails.send(opts);
  } else {
    console.log('[Email Mock]', opts);
  }
}
```

### Email-Service

```typescript
// modules/notifications/emailService.ts

async function notifyNewOrder(orderId: number) { /* ... */ }
async function notifyOrderConfirmed(orderId: number) { /* ... */ }
async function notifyOrderReady(orderId: number) { /* ... */ }
async function notifyPaymentFailed(orderId: number) { /* ... */ }
```

### Trigger

In `orderService.patchStatus` + `paymentService.verifyWebhook` — Email wird **nach** DB-Update asynchron gesendet (BullMQ Job, queue: `email-notifications`).

## HTML-Templates

Einfache responsive HTML-Templates inline (kein Mustache/Handlebars im MVP):

```typescript
// modules/notifications/templates/newOrder.ts
export function newOrderEmail(order) {
  return {
    subject: `Neue Bestellung #${order.id} — wirtschaft`,
    html: `<h1>Neue Bestellung!</h1>
<p>Bestellung #${order.id} von ${order.consumerName}</p>
<a href="${BASE_URL}/orders/${order.id}">Zur Bestellung</a>`,
    text: `Neue Bestellung #${order.id}`,
  };
}
```

## .env-Einträge

```
RESEND_API_KEY=re_xxxxx
EMAIL_FROM=noreply@wirtschaft.de
BASE_URL=http://localhost:5173   # production: https://wirtschaft.de
```

## Tests

- [ ] Email-Queue job wird bei CONFIRMED dispatched
- [ ] Email-Queue job wird bei READY dispatched
- [ ] Email-Queue job wird bei Payment FAILED dispatched
- [ ] Email wird NICHT bei PENDING gesendet
- [ ] NODE_ENV=production → Resend aufgerufen
- [ ] NODE_ENV=test → Console-Log, kein Resend
