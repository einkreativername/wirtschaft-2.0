/**
 * Newsletter-Subscribe-Service (Welle 11 #11-5)
 *
 * Double-Opt-In Flow:
 *  1. POST /api/newsletter/subscribe → PENDING + verifyToken → emailService.send (verification link)
 *  2. GET  /api/newsletter/verify?token=... → VERIFIED
 *  3. GET  /api/newsletter/unsubscribe?token=... → UNSUBSCRIBED
 *
 * Idempotent: erneute Subscribe-Calls für bereits VERIFIED-Mail geben
 * "already_subscribed" zurück, ohne neuen Token / Email zu generieren.
 */
import { randomBytes } from 'node:crypto';
import { and as _and, eq, sql } from 'drizzle-orm';
void _and; // kept for future filter use (e.g. multi-tenant scoping)
import { z } from 'zod';
import { db } from '../../db/client.js';
import { newsletterSubscribers, type NewsletterStatus } from '../../db/schema.js';
import { logger } from '../../lib/logger.js';

export const subscribeSchema = z.object({
  email: z.string().email().max(255).transform((s) => s.toLowerCase().trim()),
  locale: z.enum(['de', 'en']).default('de'),
  source: z.string().max(50).optional(),
});

export type SubscribeInput = z.infer<typeof subscribeSchema>;

export interface SubscribeResult {
  status: 'verification_sent' | 'already_subscribed' | 'already_pending';
  email: string;
  verifyToken?: string;
}

export const verifyTokenSchema = z.string().min(32).max(64);

function generateToken(): string {
  return randomBytes(32).toString('hex');
}

export const newsletterService = {
  /**
   * Subscribe: Insert or update, generate verify token, trigger verification email.
   * - PENDING re-subscribe: neuer Token + neue Email
   * - VERIFIED re-subscribe: kein neuer Token, "already_subscribed" zurück
   * - UNSUBSCRIBED re-subscribe: zurücksetzen auf PENDING + neuer Token
   */
  async subscribe(input: SubscribeInput): Promise<SubscribeResult> {
    const validated = subscribeSchema.parse(input);
    const email = validated.email;

    // Existiert bereits?
    const [existing] = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, email))
      .limit(1);

    if (existing?.status === 'VERIFIED') {
      return { status: 'already_subscribed', email };
    }

    const token = generateToken();

    if (existing) {
      // PENDING oder UNSUBSCRIBED → update mit neuem Token
      await db
        .update(newsletterSubscribers)
        .set({
          verifyToken: token,
          status: 'PENDING' as NewsletterStatus,
          locale: validated.locale,
          source: validated.source ?? null,
          unsubscribedAt: null,
        })
        .where(eq(newsletterSubscribers.id, existing.id));
    } else {
      await db.insert(newsletterSubscribers).values({
        email,
        locale: validated.locale,
        status: 'PENDING' as NewsletterStatus,
        verifyToken: token,
        source: validated.source ?? null,
      });
    }

    // Verification-Email senden (fire-and-forget)
    void this.sendVerificationEmail(email, token, validated.locale).catch((err) => {
      logger.warn({ err, email }, 'newsletterService: verification email failed');
    });

    return { status: 'verification_sent', email, verifyToken: token };
  },

  /**
   * Verify: Token einlösen, Status auf VERIFIED.
   */
  async verify(token: string): Promise<{ ok: true; email: string } | { ok: false; reason: string }> {
    const validated = verifyTokenSchema.parse(token);

    const [row] = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.verifyToken, validated))
      .limit(1);

    if (!row) {
      return { ok: false, reason: 'invalid_token' };
    }
    if (row.status === 'VERIFIED') {
      return { ok: true, email: row.email };
    }
    if (row.status === 'UNSUBSCRIBED') {
      return { ok: false, reason: 'unsubscribed' };
    }

    await db
      .update(newsletterSubscribers)
      .set({ status: 'VERIFIED' as NewsletterStatus, verifiedAt: new Date() })
      .where(eq(newsletterSubscribers.id, row.id));

    return { ok: true, email: row.email };
  },

  /**
   * Unsubscribe: Token einlösen, Status auf UNSUBSCRIBED.
   */
  async unsubscribe(token: string): Promise<{ ok: true; email: string } | { ok: false; reason: string }> {
    const validated = verifyTokenSchema.parse(token);

    const [row] = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.verifyToken, validated))
      .limit(1);

    if (!row) {
      return { ok: false, reason: 'invalid_token' };
    }

    await db
      .update(newsletterSubscribers)
      .set({ status: 'UNSUBSCRIBED' as NewsletterStatus, unsubscribedAt: new Date() })
      .where(eq(newsletterSubscribers.id, row.id));

    return { ok: true, email: row.email };
  },

  /**
   * Status-Stats (Admin).
   */
  async getStats(): Promise<{ total: number; pending: number; verified: number; unsubscribed: number }> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw SQL row
    const result: any = await db.execute(sql`
      SELECT
        COUNT(*)::INT AS total,
        COUNT(*) FILTER (WHERE status = 'PENDING')::INT AS pending,
        COUNT(*) FILTER (WHERE status = 'VERIFIED')::INT AS verified,
        COUNT(*) FILTER (WHERE status = 'UNSUBSCRIBED')::INT AS unsubscribed
      FROM wirtschaft2.newsletter_subscribers
    `);
    const arr = Array.isArray(result) ? result : (result.rows ?? []);
    const r = arr[0] ?? { total: 0, pending: 0, verified: 0, unsubscribed: 0 };
    return {
      total: Number(r.total),
      pending: Number(r.pending),
      verified: Number(r.verified),
      unsubscribed: Number(r.unsubscribed),
    };
  },

  /**
   * Verification-Email senden — nutzt die zentrale sendEmail-Funktion.
   * Non-blocking, Fehler werden geloggt.
   */
  async sendVerificationEmail(email: string, token: string, locale: 'de' | 'en'): Promise<void> {
    const { sendEmail } = await import('../../lib/email.js');
    const baseUrl = process.env['PUBLIC_WEBAPP_URL'] ?? 'http://localhost:5173';
    const verifyUrl = `${baseUrl}/api/newsletter/verify?token=${encodeURIComponent(token)}`;

    const subject =
      locale === 'de'
        ? 'Bitte bestätige deine Newsletter-Anmeldung'
        : 'Please confirm your newsletter subscription';
    const text =
      locale === 'de'
        ? `Danke für dein Interesse am WIRtschaft-Newsletter!\n\nBitte bestätige deine Anmeldung mit einem Klick:\n${verifyUrl}\n\nWenn du dich nicht angemeldet hast, ignoriere diese Email einfach.`
        : `Thanks for signing up for the WIRtschaft newsletter!\n\nPlease confirm your subscription by clicking:\n${verifyUrl}\n\nIf you didn't sign up, just ignore this email.`;
    const html = text.replace(/\n/g, '<br>');

    await sendEmail({ to: email, subject, text, html });
  },
};
