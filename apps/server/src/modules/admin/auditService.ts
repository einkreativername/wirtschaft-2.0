/**
 * Audit-Service (Welle 10 — Digital Dorflife)
 *
 * Append-only Audit-Log für Admin-Aktionen. Immutable: kein Update/Delete.
 * Jede Aktion schreibt einen Eintrag mit Actor, Target, Metadata, IP, UA.
 */
import { and, desc, eq, gte, lte, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { auditLog, type AuditLogEntry, users } from '../../db/schema.js';
import { logger } from '../../lib/logger.js';

export type AuditTargetType =
  | 'user'
  | 'pilot_region'
  | 'edge_node'
  | 'municipal_profile'
  | 'producer_profile'
  | 'group'
  | 'product'
  | 'system';

export interface AuditEvent {
  actorId: number | null;
  actorEmail?: string | null;
  action: string;
  targetType: AuditTargetType;
  targetId?: string | number | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Persist a single audit event. Fire-and-forget for non-blocking logging
 * via .catch — never throws.
 */
export async function logAudit(event: AuditEvent): Promise<void> {
  try {
    let actorEmail = event.actorEmail;
    if (!actorEmail && event.actorId) {
      const [u] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, event.actorId))
        .limit(1);
      actorEmail = u?.email ?? null;
    }

    await db.insert(auditLog).values({
      actorId: event.actorId,
      actorEmail: actorEmail ?? null,
      action: event.action,
      targetType: event.targetType,
      targetId: event.targetId != null ? String(event.targetId) : null,
      metadata: event.metadata ?? {},
      ipAddress: event.ipAddress ?? null,
      userAgent: event.userAgent ?? null,
    });
  } catch (err) {
    // Audit-Log darf die eigentliche Aktion nie blockieren
    logger.error({ err, event }, 'audit log failed');
  }
}

export interface ListAuditOptions {
  actorId?: number;
  action?: string;
  targetType?: string;
  targetId?: string;
  since?: Date;
  until?: Date; // Welle 11 #11-3: dateRange
  limit?: number;
  offset?: number;
}

export interface ListAuditResult {
  entries: (AuditLogEntry & { actorEmailSnapshot: string | null })[];
  total: number;
}

/**
 * List audit entries with optional filters. Newest first.
 */
export async function listAudit(opts: ListAuditOptions = {}): Promise<ListAuditResult> {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 200);
  const offset = Math.max(opts.offset ?? 0, 0);
  const conditions: SQL[] = [];
  if (opts.actorId) conditions.push(eq(auditLog.actorId, opts.actorId));
  if (opts.action) conditions.push(eq(auditLog.action, opts.action));
  if (opts.targetType) conditions.push(eq(auditLog.targetType, opts.targetType));
  if (opts.targetId) conditions.push(eq(auditLog.targetId, opts.targetId));
  if (opts.since) conditions.push(gte(auditLog.createdAt, opts.since));
  if (opts.until) conditions.push(lte(auditLog.createdAt, opts.until));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, [{ count }]] = await Promise.all([
    db
      .select()
      .from(auditLog)
      .where(where)
      .orderBy(desc(auditLog.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(auditLog)
      .where(where),
  ]);

  return {
    entries: rows.map((r) => ({ ...r, actorEmailSnapshot: r.actorEmail })),
    total: Number(count),
  };
}

/**
 * Welle 11 #11-3: CSV-Export (DSGVO Art. 15 — Auskunftsrecht).
 * Streamt alle gefilterten Einträge (max 10k) als CSV.
 * Kein Limit/Pagination (max 10k Hard-Cap als DoS-Schutz).
 */
export async function listAuditForExport(opts: Omit<ListAuditOptions, 'limit' | 'offset'>): Promise<AuditLogEntry[]> {
  const conditions: SQL[] = [];
  if (opts.actorId) conditions.push(eq(auditLog.actorId, opts.actorId));
  if (opts.action) conditions.push(eq(auditLog.action, opts.action));
  if (opts.targetType) conditions.push(eq(auditLog.targetType, opts.targetType));
  if (opts.targetId) conditions.push(eq(auditLog.targetId, opts.targetId));
  if (opts.since) conditions.push(gte(auditLog.createdAt, opts.since));
  if (opts.until) conditions.push(lte(auditLog.createdAt, opts.until));

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const rows = await db
    .select()
    .from(auditLog)
    .where(where)
    .orderBy(desc(auditLog.createdAt))
    .limit(10_000);
  return rows;
}

/**
 * Welle 11 #11-3: CSV-String aus Audit-Einträgen erzeugen.
 * Standard-CSV: Header-Zeile + Komma-separiert + Quotes für JSON-Felder.
 */
export function auditEntriesToCsv(entries: AuditLogEntry[]): string {
  const header = 'id,createdAt,actorId,actorEmail,action,targetType,targetId,ipAddress,userAgent,metadata';
  const escape = (val: string | null | undefined): string => {
    if (val == null) return '';
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return '"' + val.replace(/"/g, '""') + '"';
    }
    return val;
  };
  const rows = entries.map((e) =>
    [
      e.id,
      e.createdAt instanceof Date ? e.createdAt.toISOString() : e.createdAt,
      e.actorId ?? '',
      e.actorEmail ?? '',
      e.action,
      e.targetType,
      e.targetId ?? '',
      e.ipAddress ?? '',
      e.userAgent ?? '',
      JSON.stringify(e.metadata ?? {}),
    ]
      .map((v) => escape(String(v)))
      .join(','),
  );
  return [header, ...rows].join('\n');
}
