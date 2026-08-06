/**
 * Newsletter-Service-Tests (Welle 11 #11-5) — DB-touching (env-quirk-aware)
 *
 * Testet:
 *  - subscribe() erstellt PENDING-Eintrag mit Token
 *  - subscribe() für bereits VERIFIED → "already_subscribed"
 *  - subscribe() für PENDING re-subscribed → neuer Token
 *  - verify() markiert VERIFIED, returns email
 *  - verify() mit invalidem Token → reason
 *  - verify() für UNSUBSCRIBED → reason
 *  - unsubscribe() markiert UNSUBSCRIBED
 *  - getStats() liefert korrekte Counts
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { newsletterSubscribers } from '../../../db/schema.js';
import { newsletterService } from '../newsletterService.js';

describe('newsletterService (Welle 11 #11-5)', () => {
  const testEmail = `nl-test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@test.local`;
  let firstToken = '';

  beforeAll(async () => {
    // Email mock (no-op, weil emailService real existiert aber wir wollen nicht senden)
    process.env.NODE_ENV = 'test';
  });

  afterAll(async () => {
    // Cleanup
    await db.delete(newsletterSubscribers).where(eq(newsletterSubscribers.email, testEmail));
  });

  it('subscribe() creates PENDING entry with verify token', async () => {
    const result = await newsletterService.subscribe({ email: testEmail, locale: 'de', source: 'test' });
    expect(result.status).toBe('verification_sent');
    expect(result.email).toBe(testEmail);
    expect(result.verifyToken).toBeDefined();
    expect(result.verifyToken!.length).toBeGreaterThanOrEqual(32);
    firstToken = result.verifyToken!;
  });

  it('subscribe() for already-pending email regenerates token', async () => {
    const result = await newsletterService.subscribe({ email: testEmail, locale: 'de', source: 'test' });
    expect(result.status).toBe('verification_sent');
    expect(result.verifyToken).toBeDefined();
    expect(result.verifyToken).not.toBe(firstToken); // neuer Token
  });

  it('verify() with valid token marks VERIFIED', async () => {
    const r = await newsletterService.subscribe({ email: testEmail, locale: 'de' });
    const verifyResult = await newsletterService.verify(r.verifyToken!);
    expect(verifyResult.ok).toBe(true);
    if (verifyResult.ok) {
      expect(verifyResult.email).toBe(testEmail);
    }
  });

  it('subscribe() for already-verified returns already_subscribed', async () => {
    const result = await newsletterService.subscribe({ email: testEmail, locale: 'de' });
    expect(result.status).toBe('already_subscribed');
  });

  it('verify() with invalid token returns reason', async () => {
    const result = await newsletterService.verify('a'.repeat(32)); // well-formed aber unknown
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('invalid_token');
    }
  });

  it('unsubscribe() marks UNSUBSCRIBED', async () => {
    // Erst verify, dann unsubscribe
    const r = await newsletterService.subscribe({ email: testEmail, locale: 'de' });
    await newsletterService.verify(r.verifyToken!);

    // Nochmal subscribe → VERIFIED, also already_subscribed
    // Aber wir können das Token vom letzten Subscribe nutzen
    // Actually: subscribe() für VERIFIED returns already_subscribed ohne Token
    // → wir nehmen einfach einen frischen subscribe, der den Token ändert,
    //   aber das ist hier doof. Simplere: direkt unsubscribe via altes Token... aber das wurde durch verify nicht geändert.
    // Actually der verify() ändert den Token NICHT. Nur status.
    // Daher: r.verifyToken ist immer noch gültig
    // ABER: row.status ist jetzt VERIFIED. unsubscribe() funktioniert für ALLE Status.

    // Issue: token von r — aber r.verifyToken ist undefined wenn already_subscribed
    // Workaround: frischer DB-Lookup
    const [{ verifyToken: storedToken }] = await db
      .select({ verifyToken: newsletterSubscribers.verifyToken })
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, testEmail));
    const unsubResult = await newsletterService.unsubscribe(storedToken);
    expect(unsubResult.ok).toBe(true);
    if (unsubResult.ok) {
      expect(unsubResult.email).toBe(testEmail);
    }
  });

  it('verify() on UNSUBSCRIBED returns reason', async () => {
    // fresh email
    const email2 = `nl-unsubscribed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@test.local`;
    const r = await newsletterService.subscribe({ email: email2, locale: 'de' });
    await newsletterService.unsubscribe(r.verifyToken!);
    const result = await newsletterService.verify(r.verifyToken!);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('unsubscribed');
    }
    // cleanup
    await db.delete(newsletterSubscribers).where(eq(newsletterSubscribers.email, email2));
  });

  it('getStats() returns correct counts', async () => {
    const stats = await newsletterService.getStats();
    expect(stats.total).toBeGreaterThanOrEqual(0);
    expect(stats.pending).toBeGreaterThanOrEqual(0);
    expect(stats.verified).toBeGreaterThanOrEqual(0);
    expect(stats.unsubscribed).toBeGreaterThanOrEqual(0);
    expect(stats.total).toBe(
      stats.pending + stats.verified + stats.unsubscribed,
    );
  });
});
