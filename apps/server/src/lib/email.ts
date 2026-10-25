/**
 * Email-Service (Welle 7 Plan 05)
 *
 * Im Dev-Modus: loggt Emails in Pino (kein externer Call).
 * In Production: sendet via Resend (RESEND_API_KEY required).
 *
 * Verwendung:
 *   await sendEmail({ to, subject, html, text });
 */
import type { Resend } from 'resend';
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

let resendClient: Resend | false | null = null;

async function getResendClient() {
  if (resendClient !== null) return resendClient;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    logger.warn('RESEND_API_KEY not set — emails will be logged only');
    resendClient = false;
    return resendClient;
  }
  try {
    // Dynamic import vermeidet Provider-Initialisierung in Development und Tests.
    const { Resend } = await import('resend');
    resendClient = new Resend(apiKey);
    return resendClient;
  } catch (err) {
    logger.warn({ err }, 'Failed to load Resend — emails will be logged only (install `pnpm add resend` for production)');
    resendClient = false;
    return resendClient;
  }
}

export async function sendEmail(
  opts: SendEmailOptions,
): Promise<{ sent: boolean; mocked: boolean; messageId?: string }> {
  const from = opts.from ?? FROM_DEFAULT;

  if (NODE_ENV === 'test' || NODE_ENV === 'development') {
    // Dev/Tests: log only (kein externer Call)
    logger.info({ to: opts.to, from, subject: opts.subject, text: opts.text }, 'Email (mock)');
    return { sent: true, mocked: true };
  }

  const client = await getResendClient();
  if (!client) {
    logger.warn({ to: opts.to, from, subject: opts.subject }, 'Email not sent — provider unavailable');
    return { sent: false, mocked: true };
  }

  try {
    const result = await client.emails.send({
      from,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
    if (result?.error) {
      logger.error({ err: result.error, to: opts.to, subject: opts.subject }, 'Email provider rejected message');
      return { sent: false, mocked: false };
    }
    const messageId = result?.data?.id;
    if (!messageId) {
      logger.error({ to: opts.to, subject: opts.subject }, 'Email provider returned no message id');
      return { sent: false, mocked: false };
    }
    logger.info({ to: opts.to, subject: opts.subject, messageId }, 'Email sent');
    return { sent: true, mocked: false, messageId };
  } catch (err) {
    logger.error({ err, to: opts.to, subject: opts.subject }, 'Failed to send email');
    return { sent: false, mocked: false };
  }
}

export function getBaseUrl(): string {
  return BASE_URL;
}
