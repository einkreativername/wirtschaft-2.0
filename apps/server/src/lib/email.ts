/**
 * Email-Service (Welle 7 Plan 05)
 *
 * Im Dev-Modus: loggt Emails in Pino (kein externer Call).
 * In Production: sendet via Resend (RESEND_API_KEY required).
 *
 * Verwendung:
 *   await sendEmail({ to, subject, html, text });
 */
import { logger } from './logger.js';

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
  from?: string;
}

const FROM_DEFAULT = process.env.EMAIL_FROM ?? 'noreply@wirtschaft.local';
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173';
const NODE_ENV = process.env.NODE_ENV ?? 'development';

// resend ist ein optionaler Dependency (nur in Production installiert) —
// `any` ist hier akzeptabel, weil der Typ aus dem dynamischen Import kommt.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let resendClient: any | null = null;

async function getResendClient() {
  if (resendClient !== null) return resendClient;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    logger.warn('RESEND_API_KEY not set — emails will be logged only');
    resendClient = false;
    return resendClient;
  }
  try {
    // Dynamic import to avoid loading resend in test mode + handle missing dep gracefully
    // @ts-expect-error -- resend is optional, only installed in production environments
    const { Resend } = await import('resend');
    resendClient = new Resend(apiKey);
    return resendClient;
  } catch (err) {
    logger.warn({ err }, 'Failed to load Resend — emails will be logged only (install `pnpm add resend` for production)');
    resendClient = false;
    return resendClient;
  }
}

export async function sendEmail(opts: SendEmailOptions): Promise<{ sent: boolean; mocked: boolean }> {
  const from = opts.from ?? FROM_DEFAULT;

  if (NODE_ENV === 'test' || NODE_ENV === 'development') {
    // Dev/Tests: log only (kein externer Call)
    logger.info({ to: opts.to, from, subject: opts.subject, text: opts.text }, 'Email (mock)');
    return { sent: true, mocked: true };
  }

  const client = await getResendClient();
  if (!client) {
    logger.info({ to: opts.to, from, subject: opts.subject, text: opts.text }, 'Email (mock)');
    return { sent: true, mocked: true };
  }

  try {
    const result = await client.emails.send({
      from,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
    logger.info({ to: opts.to, subject: opts.subject, messageId: result?.data?.id }, 'Email sent');
    return { sent: true, mocked: false };
  } catch (err) {
    logger.error({ err, to: opts.to, subject: opts.subject }, 'Failed to send email');
    return { sent: false, mocked: false };
  }
}

export function getBaseUrl(): string {
  return BASE_URL;
}
