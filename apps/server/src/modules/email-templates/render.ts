/**
 * Email-Templates (Welle 11 #11-4) — Render-Pipeline
 *
 * Pragmatic implementation: simple HTML-Template-Strings statt MJML 5.
 * Grund: mjml 5 hat ESM-Compat-Probleme mit Node 22 + aktueller Module-Resolution.
 * Die .mjml-Files in ./templates/ bleiben als visueller Reference für
 * späteren MJML-Wrapper, der eine Pre-Compile-Pipeline macht.
 *
 * TODO: auf `mjml` 4.x downgraden ODER via CLI-Pipeline pre-compilen
 *       (siehe ADR-0010 in docs/superpowers/adrs/)
 */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = join(__dirname, 'templates');

export type TemplateId =
  | 'order-confirmed'
  | 'order-completed'
  | 'order-canceled'
  | 'order-ready'
  | 'newsletter-welcome'
  | 'newsletter-verify'
  | 'beta-welcome'
  | 'pilot-status'
  | 'review-received'
  | 'review-helpful';

const SUBJECTS: Record<TemplateId, Record<'de' | 'en', string>> = {
  'order-confirmed': {
    de: 'Deine Bestellung ist bestätigt',
    en: 'Your order has been confirmed',
  },
  'order-completed': { de: 'Bestellung abgeschlossen', en: 'Order completed' },
  'order-canceled': { de: 'Bestellung storniert', en: 'Order canceled' },
  'order-ready': { de: 'Deine Bestellung ist abholbereit', en: 'Your order is ready for pickup' },
  'newsletter-welcome': {
    de: 'Willkommen beim WIRtschaft-Newsletter',
    en: 'Welcome to the WIRtschaft newsletter',
  },
  'newsletter-verify': {
    de: 'Bestätige deine Newsletter-Anmeldung',
    en: 'Confirm your newsletter subscription',
  },
  'beta-welcome': { de: 'Willkommen in der WIRtschaft-Beta', en: 'Welcome to the WIRtschaft beta' },
  'pilot-status': { de: 'Pilot-Region Status-Update', en: 'Pilot region status update' },
  'review-received': { de: 'Du hast eine neue Bewertung erhalten', en: 'You received a new review' },
  'review-helpful': {
    de: 'Deine Bewertung wurde als hilfreich markiert',
    en: 'Your review was marked as helpful',
  },
};

/**
 * HTML-Templates (inline).
 * Layout: shared header + footer mit Brand-Farben (primary=#347356).
 */
function renderHtml(template: TemplateId, locale: 'de' | 'en', vars: Record<string, string | number>): string {
  const t = vars;
  const header = `
    <div style="background:#347356;padding:24px;text-align:center;">
      <h1 style="color:#fff;margin:0;font-size:22px;">WIRtschaft</h1>
    </div>`;
  const footer = `
    <div style="padding:16px 24px;background:#f9fafb;">
      <p style="font-size:12px;color:#9ca3af;text-align:center;margin:0;">
        WIRtschaft — Regional. Direkt. Fair. · support@wirtschaft.knaux.eu
      </p>
    </div>`;
  const body = renderBody(template, locale, t);
  return `<!doctype html>
<html lang="${locale}">
<head><meta charset="utf-8"><title>${escape(SUBJECTS[template][locale])}</title></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:Inter,system-ui,sans-serif;color:#1f2937;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f9fafb;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;">
        <tr><td>${header}</td></tr>
        <tr><td style="background:#fff;padding:32px 24px;">${body}</td></tr>
        <tr><td>${footer}</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function renderBody(
  template: TemplateId,
  locale: 'de' | 'en',
  v: Record<string, string | number>,
): string {
  switch (template) {
    case 'order-confirmed':
      return locale === 'de'
        ? `<h2 style="margin:0 0 16px;font-size:20px;">Hallo ${esc(v.consumerName)},</h2>
           <p>deine Bestellung <strong>#${esc(v.orderId)}</strong> bei <strong>${esc(v.groupName)}</strong> wurde bestätigt.</p>
           <p>Gesamtbetrag: <strong>${esc(v.totalCents)} €</strong></p>
           <p style="text-align:center;margin:24px 0;">
             <a href="${esc(v.orderUrl)}" style="background:#347356;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block;">Bestellung ansehen</a>
           </p>`
        : `<h2 style="margin:0 0 16px;font-size:20px;">Hi ${esc(v.consumerName)},</h2>
           <p>your order <strong>#${esc(v.orderId)}</strong> from <strong>${esc(v.groupName)}</strong> has been confirmed.</p>
           <p>Total: <strong>${esc(v.totalCents)} €</strong></p>
           <p style="text-align:center;margin:24px 0;">
             <a href="${esc(v.orderUrl)}" style="background:#347356;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block;">View order</a>
           </p>`;
    case 'order-completed':
      return locale === 'de'
        ? `<h2 style="margin:0 0 16px;font-size:20px;">Bestellung abgeschlossen ✓</h2>
           <p>Deine Bestellung <strong>#${esc(v.orderId)}</strong> wurde erfolgreich abgeschlossen.</p>
           <p>Vielen Dank für deinen Einkauf bei <strong>${esc(v.groupName)}</strong>.</p>`
        : `<h2 style="margin:0 0 16px;font-size:20px;">Order completed ✓</h2>
           <p>Your order <strong>#${esc(v.orderId)}</strong> has been completed successfully.</p>
           <p>Thanks for shopping with <strong>${esc(v.groupName)}</strong>.</p>`;
    case 'order-canceled':
      return locale === 'de'
        ? `<h2 style="margin:0 0 16px;font-size:20px;">Bestellung storniert</h2>
           <p>Deine Bestellung <strong>#${esc(v.orderId)}</strong> wurde storniert. ${v.reason ? `<br>Grund: ${esc(v.reason)}` : ''}</p>`
        : `<h2 style="margin:0 0 16px;font-size:20px;">Order canceled</h2>
           <p>Your order <strong>#${esc(v.orderId)}</strong> was canceled. ${v.reason ? `<br>Reason: ${esc(v.reason)}` : ''}</p>`;
    case 'order-ready':
      return locale === 'de'
        ? `<h2 style="margin:0 0 16px;font-size:20px;">Abholbereit 📦</h2>
           <p>Deine Bestellung <strong>#${esc(v.orderId)}</strong> ist abholbereit bei <strong>${esc(v.pickupLocation)}</strong>.</p>
           <p>Öffnungszeiten: ${esc(v.openingHours)}</p>`
        : `<h2 style="margin:0 0 16px;font-size:20px;">Ready for pickup 📦</h2>
           <p>Your order <strong>#${esc(v.orderId)}</strong> is ready at <strong>${esc(v.pickupLocation)}</strong>.</p>
           <p>Hours: ${esc(v.openingHours)}</p>`;
    case 'newsletter-welcome':
      return locale === 'de'
        ? `<h2 style="margin:0 0 16px;font-size:20px;">Willkommen! 🎉</h2>
           <p>Danke für deine Anmeldung zum WIRtschaft-Newsletter.</p>
           <p>Du erhältst ab jetzt regelmäßig Updates über neue Produkte, Pilot-Regionen und Dorfleben.</p>`
        : `<h2 style="margin:0 0 16px;font-size:20px;">Welcome! 🎉</h2>
           <p>Thanks for signing up for the WIRtschaft newsletter.</p>
           <p>You'll now receive regular updates on new products, pilot regions, and village life.</p>`;
    case 'newsletter-verify':
      return locale === 'de'
        ? `<h2 style="margin:0 0 16px;font-size:20px;">Bestätige deine Anmeldung</h2>
           <p>Bitte bestätige deine Newsletter-Anmeldung mit einem Klick:</p>
           <p style="text-align:center;margin:24px 0;">
             <a href="${esc(v.verifyUrl)}" style="background:#347356;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block;">Anmeldung bestätigen</a>
           </p>`
        : `<h2 style="margin:0 0 16px;font-size:20px;">Confirm your subscription</h2>
           <p>Please confirm your newsletter subscription by clicking:</p>
           <p style="text-align:center;margin:24px 0;">
             <a href="${esc(v.verifyUrl)}" style="background:#347356;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block;">Confirm</a>
           </p>`;
    case 'beta-welcome':
      return locale === 'de'
        ? `<h2 style="margin:0 0 16px;font-size:20px;">Willkommen in der Beta! 🚀</h2>
           <p>Schön, dass du dabei bist. Du kannst dich jetzt einloggen und die WIRtschaft-Beta erkunden.</p>
           <p style="text-align:center;margin:24px 0;">
             <a href="${esc(v.loginUrl)}" style="background:#347356;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block;">Jetzt einloggen</a>
           </p>`
        : `<h2 style="margin:0 0 16px;font-size:20px;">Welcome to the beta! 🚀</h2>
           <p>Glad to have you on board. Log in now to explore the WIRtschaft beta.</p>
           <p style="text-align:center;margin:24px 0;">
             <a href="${esc(v.loginUrl)}" style="background:#347356;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block;">Log in now</a>
           </p>`;
    case 'pilot-status':
      return locale === 'de'
        ? `<h2 style="margin:0 0 16px;font-size:20px;">Pilot-Region: ${esc(v.status)}</h2>
           <p>Deine Pilot-Region <strong>${esc(v.regionName)}</strong> ist jetzt im Status <strong>${esc(v.status)}</strong>.</p>
           ${v.reason ? `<p>Grund: ${esc(v.reason)}</p>` : ''}`
        : `<h2 style="margin:0 0 16px;font-size:20px;">Pilot region: ${esc(v.status)}</h2>
           <p>Your pilot region <strong>${esc(v.regionName)}</strong> is now <strong>${esc(v.status)}</strong>.</p>
           ${v.reason ? `<p>Reason: ${esc(v.reason)}</p>` : ''}`;
    case 'review-received':
      return locale === 'de'
        ? `<h2 style="margin:0 0 16px;font-size:20px;">Neue Bewertung ⭐</h2>
           <p>Du hast eine neue ${esc(v.rating)}-Sterne-Bewertung für <strong>${esc(v.productName)}</strong> erhalten.</p>
           <p>${esc(v.reviewText)}</p>`
        : `<h2 style="margin:0 0 16px;font-size:20px;">New review ⭐</h2>
           <p>You received a new ${esc(v.rating)}-star review for <strong>${esc(v.productName)}</strong>.</p>
           <p>${esc(v.reviewText)}</p>`;
    case 'review-helpful':
      return locale === 'de'
        ? `<h2 style="margin:0 0 16px;font-size:20px;">Deine Bewertung hilft! 👍</h2>
           <p>Deine Bewertung für <strong>${esc(v.productName)}</strong> wurde als hilfreich markiert.</p>
           <p>Du hilfst damit anderen Kunden bei ihrer Entscheidung.</p>`
        : `<h2 style="margin:0 0 16px;font-size:20px;">Your review helps! 👍</h2>
           <p>Your review for <strong>${esc(v.productName)}</strong> was marked as helpful.</p>
           <p>You're helping other customers make informed decisions.</p>`;
  }
}

function esc(v: string | number | undefined): string {
  if (v === undefined || v === null) return '';
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escape(s: string): string {
  return esc(s);
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/h\d>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

/**
 * Render: kompiliert Template → HTML + Text.
 *
 * @param id     - Template-Id (siehe TemplateId)
 * @param locale - 'de' | 'en'
 * @param vars   - Variablen (jeder Wert wird via String() konvertiert)
 */
export async function renderTemplate(
  id: TemplateId,
  locale: 'de' | 'en',
  vars: Record<string, string | number>,
): Promise<{ subject: string; html: string; text: string }> {
  const html = renderHtml(id, locale, vars);
  return {
    subject: SUBJECTS[id][locale],
    html,
    text: stripHtmlToText(html),
  };
}

/**
 * Bekannte Templates auflisten.
 */
export function listAvailableTemplates(): TemplateId[] {
  return Object.keys(SUBJECTS) as TemplateId[];
}

// Suppress unused-imports warning (readFile/TEMPLATES_DIR reserved for future MJML wrapper)
void readFile;
void TEMPLATES_DIR;
