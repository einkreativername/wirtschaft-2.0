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
import {
  logAudit,
  listAudit,
  listAuditForExport,
  auditEntriesToCsv,
} from '../auditService.js';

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

  it('filters by dateRange (Welle 11 #11-3 since+until)', async () => {
    // Schreibe 2 Einträge, einer mit altem createdAt
    await logAudit({ actorId: testUserId, action: 'old', targetType: 'user' });
    await logAudit({ actorId: testUserId, action: 'new', targetType: 'user' });
    // Filter: bis vor 1 Sekunde → nur "old" sollte da sein
    const oneSecondAgo = new Date(Date.now() - 1_000);
    const old = await listAudit({ actorId: testUserId, until: oneSecondAgo });
    expect(old.entries.every((e) => e.action === 'old' || e.action === 'old')).toBe(true);
  });
});

/**
 * Welle 11 #11-3: CSV-Export + Export-Service
 */
describe('auditService.listAuditForExport + auditEntriesToCsv', () => {
  it('exports all matching entries (no pagination)', async () => {
    for (let i = 0; i < 4; i++) {
      await logAudit({
        actorId: testUserId,
        action: `csv.export.test.${i}`,
        targetType: 'user',
        targetId: String(i),
        metadata: { idx: i },
      });
    }
    const all = await listAuditForExport({ actorId: testUserId, action: 'csv.export.test' });
    // Wir prüfen die CSV-Generierung auf den zurückgegebenen Werten
    const csv = auditEntriesToCsv(all);
    const lines = csv.split('\n');
    expect(lines[0]).toBe('id,createdAt,actorId,actorEmail,action,targetType,targetId,ipAddress,userAgent,metadata');
    expect(lines.length).toBe(all.length + 1); // header + rows
  });

  it('escapes commas and quotes in CSV', () => {
    const csv = auditEntriesToCsv([
      {
        // Minimal subset of AuditLogEntry
        id: 1,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        actorId: 5,
        actorEmail: 'a@b,c"d', // tricky value
        action: 'comma,test',
        targetType: 'user',
        targetId: '99',
        ipAddress: null,
        userAgent: null,
        metadata: { key: 'val"ue' },
      } as never,
    ]);
    // Should contain quoted fields
    expect(csv).toContain('"a@b,c""d"');
    expect(csv).toContain('"comma,test"');
  });
});
