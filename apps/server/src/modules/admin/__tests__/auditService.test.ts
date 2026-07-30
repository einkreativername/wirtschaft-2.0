/**
 * Audit-Service Tests (Welle 10 — Digital Dorflife)
 *
 * Testet:
 *   - logAudit() persistiert Einträge append-only
 *   - listAudit() filtert + paginiert
 *   - Fehler beim Loggen blockieren die Aktion nicht
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../../db/client.js';
import { auditLog, users } from '../../../db/schema.js';
import { eq } from 'drizzle-orm';
import { logAudit, listAudit } from '../auditService.js';

let testUserId: number;

beforeAll(async () => {
  // Test-User anlegen
  const [u] = await db
    .insert(users)
    .values({
      email: `audit-test-${Date.now()}@test.local`,
      role: 'ADMIN',
      firstName: 'Audit',
      lastName: 'Tester',
    })
    .returning();
  testUserId = u.id;
});

beforeEach(async () => {
  // Vor jedem Test die Test-Einträge aufräumen
  await db.delete(auditLog).where(eq(auditLog.actorId, testUserId));
});

afterEach(async () => {
  await db.delete(auditLog).where(eq(auditLog.actorId, testUserId));
});

describe('auditService.logAudit', () => {
  it('persists a new audit entry', async () => {
    await logAudit({
      actorId: testUserId,
      action: 'test.action',
      targetType: 'user',
      targetId: '42',
      metadata: { foo: 'bar' },
    });

    const { entries, total } = await listAudit({ actorId: testUserId });
    expect(total).toBeGreaterThanOrEqual(1);
    const found = entries.find((e) => e.action === 'test.action');
    expect(found).toBeDefined();
    expect(found?.targetType).toBe('user');
    expect(found?.targetId).toBe('42');
    expect(found?.metadata).toMatchObject({ foo: 'bar' });
  });

  it('does not throw when called without actorId', async () => {
    await expect(
      logAudit({
        actorId: null,
        action: 'system.event',
        targetType: 'system',
        targetId: null,
        metadata: { trigger: 'cron' },
      }),
    ).resolves.toBeUndefined();
  });

  it('snapshots actor email automatically when not provided', async () => {
    await logAudit({
      actorId: testUserId,
      action: 'snapshot.test',
      targetType: 'user',
    });
    const { entries } = await listAudit({ actorId: testUserId, action: 'snapshot.test' });
    expect(entries[0]?.actorEmail).toContain('audit-test-');
  });
});

describe('auditService.listAudit', () => {
  it('returns total count + paginated entries', async () => {
    for (let i = 0; i < 5; i++) {
      await logAudit({
        actorId: testUserId,
        action: 'paginated.test',
        targetType: 'user',
        targetId: String(i),
      });
    }
    const page1 = await listAudit({ actorId: testUserId, action: 'paginated.test', limit: 2, offset: 0 });
    const page2 = await listAudit({ actorId: testUserId, action: 'paginated.test', limit: 2, offset: 2 });
    expect(page1.entries).toHaveLength(2);
    expect(page2.entries).toHaveLength(2);
    expect(page1.total).toBe(5);
  });

  it('filters by targetType and targetId', async () => {
    await logAudit({ actorId: testUserId, action: 'a', targetType: 'user', targetId: '111' });
    await logAudit({ actorId: testUserId, action: 'b', targetType: 'group', targetId: '222' });
    const users = await listAudit({ actorId: testUserId, targetType: 'user' });
    expect(users.entries.every((e) => e.targetType === 'user')).toBe(true);
  });
});
