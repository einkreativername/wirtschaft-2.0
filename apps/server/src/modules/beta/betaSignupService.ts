/**
 * Beta-Signup Service (Welle 6 Plan 03/04)
 */
import { and, desc, eq, ilike, sql } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { betaSignups, type BetaSignupStatus } from '../../db/schema.js';
import { BadRequestError, NotFoundError } from '../../lib/error.js';
import { escapeLikePattern } from '../../lib/sql.js';
import { getAllSettings } from '../admin/settingsService.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createBetaSignup(input: {
  email: string;
  name?: string;
  roleInterest?: string;
  message?: string;
}) {
  const settings = await getAllSettings();
  if (!settings.betaSignupActive) {
    throw new BadRequestError('Beta signup is currently closed');
  }

  const email = input.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new BadRequestError('Invalid email');

  const role = input.roleInterest ?? 'CONSUMER';
  if (!['CONSUMER', 'PRODUCER', 'MUNICIPAL'].includes(role)) {
    throw new BadRequestError('Invalid roleInterest');
  }

  const [row] = await db
    .insert(betaSignups)
    .values({
      email,
      name: input.name?.trim() || null,
      roleInterest: role,
      message: input.message?.trim() || null,
      status: 'PENDING',
    })
    .returning();

  return row!;
}

export async function listBetaSignups(opts: {
  status?: BetaSignupStatus;
  q?: string;
  limit?: number;
  offset?: number;
} = {}) {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 200);
  const offset = Math.max(opts.offset ?? 0, 0);
  const conditions = [];
  if (opts.status) conditions.push(eq(betaSignups.status, opts.status));
  if (opts.q?.trim()) {
    const q = `%${escapeLikePattern(opts.q.trim())}%`;
    conditions.push(ilike(betaSignups.email, q));
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [countRow]] = await Promise.all([
    db
      .select()
      .from(betaSignups)
      .where(where)
      .orderBy(desc(betaSignups.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`COUNT(*)::int` }).from(betaSignups).where(where),
  ]);

  return {
    signups: rows,
    total: Number(countRow?.count ?? 0),
    limit,
    offset,
  };
}

export async function updateBetaSignupStatus(id: number, status: BetaSignupStatus) {
  if (!['PENDING', 'CONTACTED', 'CONVERTED', 'REJECTED'].includes(status)) {
    throw new BadRequestError('Invalid status');
  }
  const [row] = await db
    .update(betaSignups)
    .set({ status, updatedAt: new Date() })
    .where(eq(betaSignups.id, id))
    .returning();
  if (!row) throw new NotFoundError(`Beta signup ${id} not found`);
  return row;
}
