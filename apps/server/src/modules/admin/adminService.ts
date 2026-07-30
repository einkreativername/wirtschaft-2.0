/**
 * Admin-Service (Welle 6 Plan 01)
 *
 * Platform-Stats + User-Management. Alle Public-Methods setzen ADMIN-Rolle voraus
 * (Enforcement in Routes via requireRole('ADMIN'); Service ist die Daten-Schicht).
 */
import { and, asc, desc, eq, gte, ilike, inArray, isNull, notInArray, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client.js';
import {
  groups,
  orders,
  users,
  products,
  pickupLocations,
  refreshTokens,
  type User,
} from '../../db/schema.js';
import { NotFoundError, BadRequestError } from '../../lib/error.js';
import { logger } from '../../lib/logger.js';
import { escapeLikePattern } from '../../lib/sql.js';
import { logAudit } from './auditService.js';
import { userStatusHistory } from '../../db/schema.js';

/** Throws if a mutation would leave zero active admins on the platform. */
function assertAdminCoverageRemains(remainingActiveAdminCount: number): void {
  if (remainingActiveAdminCount === 0) {
    throw new BadRequestError('Cannot remove the last active admin(s)');
  }
}

async function revokeRefreshTokensForUsers(userIds: number[]): Promise<void> {
  if (userIds.length === 0) return;
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(inArray(refreshTokens.userId, userIds), isNull(refreshTokens.revokedAt)));
}

export interface PlatformStats {
  totalUsers: number;
  totalProducers: number;
  totalGroups: number;
  orders30d: number;
  revenue30dCents: number;
  pendingVerifications: number;
  activeUsers: number;
}

export interface AdminUserListItem {
  id: number;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  isActive: boolean;
  onboarded: boolean;
  emailVerified: boolean;
  createdAt: Date;
  lastLoginAt: Date | null;
}

export interface ListUsersOptions {
  q?: string;
  role?: string;
  isActive?: boolean;
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'email' | 'role';
  sortDir?: 'asc' | 'desc';
}

export interface ListUsersResult {
  users: AdminUserListItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface UpdateAdminUserInput {
  isActive?: boolean;
  role?: 'CONSUMER' | 'PRODUCER' | 'MUNICIPAL' | 'ADMIN';
  firstName?: string | null;
  lastName?: string | null;
  onboarded?: boolean;
}

export interface RecentActivityItem {
  type: 'user_registered' | 'order_created' | 'group_created';
  id: number;
  label: string;
  createdAt: Date;
}

function toListItem(u: User): AdminUserListItem {
  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    role: u.role,
    isActive: u.isActive,
    onboarded: u.onboarded,
    emailVerified: u.emailVerified,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  };
}

export async function getPlatformStats(): Promise<PlatformStats> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [[usersRow], [producersRow], [groupsRow], [ordersRow], [pendingRow], [activeRow]] =
    await Promise.all([
      db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(users)
        .where(isNull(users.deletedAt)),
      db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(users)
        .where(and(isNull(users.deletedAt), eq(users.role, 'PRODUCER'))),
      db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(groups)
        .where(isNull(groups.deletedAt)),
      db
        .select({
          count: sql<number>`COUNT(*)::int`,
          revenue: sql<number>`COALESCE(SUM(${orders.totalCents}), 0)::bigint`,
        })
        .from(orders)
        .where(gte(orders.createdAt, thirtyDaysAgo)),
      db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(groups)
        .where(
          and(isNull(groups.deletedAt), eq(groups.isVerified, false), eq(groups.isActive, true)),
        ),
      db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(users)
        .where(and(isNull(users.deletedAt), eq(users.isActive, true))),
    ]);

  return {
    totalUsers: Number(usersRow?.count ?? 0),
    totalProducers: Number(producersRow?.count ?? 0),
    totalGroups: Number(groupsRow?.count ?? 0),
    orders30d: Number(ordersRow?.count ?? 0),
    revenue30dCents: Number(ordersRow?.revenue ?? 0),
    pendingVerifications: Number(pendingRow?.count ?? 0),
    activeUsers: Number(activeRow?.count ?? 0),
  };
}

export async function listUsers(opts: ListUsersOptions = {}): Promise<ListUsersResult> {
  const limit = Math.min(Math.max(opts.limit ?? 20, 1), 100);
  const offset = Math.max(opts.offset ?? 0, 0);
  const sortBy = opts.sortBy ?? 'createdAt';
  const sortDir = opts.sortDir ?? 'desc';

  const conditions: SQL[] = [isNull(users.deletedAt)];

  if (opts.role) {
    conditions.push(eq(users.role, opts.role));
  }
  if (opts.isActive !== undefined) {
    conditions.push(eq(users.isActive, opts.isActive));
  }
  if (opts.q?.trim()) {
    const q = `%${escapeLikePattern(opts.q.trim())}%`;
    conditions.push(
      or(ilike(users.email, q), ilike(users.firstName, q), ilike(users.lastName, q))!,
    );
  }

  const where = and(...conditions);

  const sortCol =
    sortBy === 'email' ? users.email : sortBy === 'role' ? users.role : users.createdAt;
  const orderFn = sortDir === 'asc' ? asc : desc;

  const [rows, [countRow]] = await Promise.all([
    db
      .select()
      .from(users)
      .where(where)
      .orderBy(orderFn(sortCol))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`COUNT(*)::int` }).from(users).where(where),
  ]);

  return {
    users: rows.map(toListItem),
    total: Number(countRow?.count ?? 0),
    limit,
    offset,
  };
}

export async function getUserAdmin(userId: number): Promise<AdminUserListItem> {
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)))
    .limit(1);
  if (!user) throw new NotFoundError(`User ${userId} not found`);
  return toListItem(user);
}

export async function updateUserAdmin(
  userId: number,
  data: UpdateAdminUserInput,
  actorId: number,
): Promise<AdminUserListItem> {
  if (data.role !== undefined) {
    const allowed = ['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN'];
    if (!allowed.includes(data.role)) {
      throw new BadRequestError(`Invalid role: ${data.role}`);
    }
  }

  const demotesOrDeactivates =
    (data.role !== undefined && data.role !== 'ADMIN') || data.isActive === false;

  // The last-active-admin check reads admin rows, decides, then writes — done
  // inside one transaction with FOR UPDATE row locks so a concurrent request
  // demoting/deactivating a DIFFERENT admin can't race this decision (both
  // would otherwise see "another admin is still active" and both proceed).
  const { updated, wasAdmin, currentSnapshot } = await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(users)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .limit(1)
      .for('update');
    if (!current) throw new NotFoundError(`User ${userId} not found`);

    if (demotesOrDeactivates && current.role === 'ADMIN' && current.isActive) {
      if (actorId === userId) {
        throw new BadRequestError('Admins cannot change their own role or active status');
      }
      const otherActiveAdmins = await tx
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            isNull(users.deletedAt),
            eq(users.role, 'ADMIN'),
            eq(users.isActive, true),
            notInArray(users.id, [userId]),
          ),
        )
        .for('update');
      assertAdminCoverageRemains(otherActiveAdmins.length);
    }

    const [row] = await tx
      .update(users)
      .set({
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
        ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
        ...(data.onboarded !== undefined ? { onboarded: data.onboarded } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .returning();
    if (!row) throw new NotFoundError(`User ${userId} not found`);

    return {
      updated: row,
      wasAdmin: current.role === 'ADMIN',
      currentSnapshot: {
        email: current.email,
        role: current.role,
        isActive: current.isActive,
        firstName: current.firstName,
        lastName: current.lastName,
        onboarded: current.onboarded,
      },
    };
  });

  // Revoked instead of re-checked per-request: closes the window where a
  // demoted/deactivated user could silently mint fresh access tokens via
  // /auth/refresh with their old privileges (the still-unexpired access
  // token itself remains valid until it naturally expires, ~15min). Applied
  // for any deactivation (any role), and additionally for an ADMIN's role
  // downgrade even without deactivating, matching bulkSetActive's behavior.
  if (data.isActive === false || (demotesOrDeactivates && wasAdmin)) {
    await revokeRefreshTokensForUsers([userId]);
  }

  // Audit-Log (Welle 10 — Digital Dorflife)
  // Loggt jede Rollen- und Status-Änderung für Nachvollziehbarkeit.
  const auditEntries: Array<{ action: string; metadata: Record<string, unknown> }> = [];
  if (data.role !== undefined && data.role !== currentSnapshot.role) {
    auditEntries.push({
      action: 'user.role_change',
      metadata: { from: currentSnapshot.role, to: data.role },
    });
  }
  if (data.isActive !== undefined && data.isActive !== currentSnapshot.isActive) {
    auditEntries.push({
      action: 'user.active_change',
      metadata: { from: currentSnapshot.isActive, to: data.isActive },
    });
  }
  if (data.firstName !== undefined || data.lastName !== undefined) {
    auditEntries.push({
      action: 'user.profile_change',
      metadata: {
        firstName: {
          from: currentSnapshot.firstName,
          to: data.firstName ?? currentSnapshot.firstName,
        },
        lastName: {
          from: currentSnapshot.lastName,
          to: data.lastName ?? currentSnapshot.lastName,
        },
      },
    });
  }
  if (data.onboarded !== undefined && data.onboarded !== currentSnapshot.onboarded) {
    auditEntries.push({
      action: 'user.onboarded_change',
      metadata: { from: currentSnapshot.onboarded, to: data.onboarded },
    });
  }
  for (const e of auditEntries) {
    await logAudit({
      actorId,
      action: e.action,
      targetType: 'user',
      targetId: userId,
      metadata: { ...e.metadata, email: currentSnapshot.email },
    });
  }

  logger.info({ actorId, targetUserId: userId, changes: data }, 'admin updated user');

  return toListItem(updated);
}

/**
 * Welle 10: Setze User-Status mit Workflow-Validierung + Status-History.
 * PENDING → ACTIVE → SUSPENDED → ARCHIVED (alle Übergänge erlaubt mit reason)
 */
export interface SetUserStatusInput {
  to: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
  reason?: string;
}

const STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED', 'ARCHIVED'] as const;

export async function setUserStatus(
  userId: number,
  input: SetUserStatusInput,
  actorId: number,
): Promise<{ user: AdminUserListItem; fromStatus: string | null; toStatus: string }> {
  if (!STATUSES.includes(input.to)) {
    throw new BadRequestError(`Invalid status: ${input.to}`);
  }

  const { updated, fromStatus } = await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(users)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .limit(1)
      .for('update');
    if (!current) throw new NotFoundError(`User ${userId} not found`);

    const [row] = await tx
      .update(users)
      .set({ isActive: input.to === 'ACTIVE', updatedAt: new Date() })
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .returning();

    await tx.insert(userStatusHistory).values({
      userId,
      fromStatus: fromStatusOf(current),
      toStatus: input.to,
      reason: input.reason ?? null,
      changedBy: actorId,
    });

    return { updated: row, fromStatus: fromStatusOf(current) };
  });

  if (input.to === 'SUSPENDED' || input.to === 'ARCHIVED') {
    await revokeRefreshTokensForUsers([userId]);
  }

  await logAudit({
    actorId,
    action: 'user.status_change',
    targetType: 'user',
    targetId: userId,
    metadata: { from: fromStatus, to: input.to, reason: input.reason ?? null },
  });

  logger.info({ actorId, userId, from: fromStatus, to: input.to }, 'user status changed');
  return { user: toListItem(updated), fromStatus, toStatus: input.to };
}

function fromStatusOf(u: { isActive: boolean; onboarded: boolean }): string {
  if (!u.isActive) return 'SUSPENDED';
  if (!u.onboarded) return 'PENDING';
  return 'ACTIVE';
}

export async function softDeleteUserAdmin(userId: number, actorId: number): Promise<void> {
  if (actorId === userId) {
    throw new BadRequestError('Admins cannot delete their own account');
  }

  await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(users)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .limit(1)
      .for('update');
    if (!current) throw new NotFoundError(`User ${userId} not found`);

    if (current.role === 'ADMIN' && current.isActive) {
      const otherActiveAdmins = await tx
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            isNull(users.deletedAt),
            eq(users.role, 'ADMIN'),
            eq(users.isActive, true),
            notInArray(users.id, [userId]),
          ),
        )
        .for('update');
      assertAdminCoverageRemains(otherActiveAdmins.length);
    }

    const [row] = await tx
      .update(users)
      .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .returning({ id: users.id });
    if (!row) throw new NotFoundError(`User ${userId} not found`);
  });

  // Soft-delete always deactivates, regardless of role — revoke unconditionally
  // (consistent with bulkSetActive; see updateUserAdmin's comment for why).
  await revokeRefreshTokensForUsers([userId]);

  logger.info({ actorId, targetUserId: userId }, 'admin soft-deleted user');
}

export async function bulkSetActive(
  userIds: number[],
  isActive: boolean,
  actorId: number,
): Promise<number> {
  if (userIds.length === 0) return 0;

  // A bulk action can never touch the caller's own account, even if it was
  // included (e.g. a "select all" click) — self-lockout must go through the
  // single-user endpoint's explicit guard, not slip through in bulk.
  const targetIds = userIds.filter((id) => id !== actorId);
  if (targetIds.length === 0) return 0;

  const updatedIds = await db.transaction(async (tx) => {
    if (!isActive) {
      // One locked query answers both "how many active admins are in the
      // target set" and "how many would remain outside it" — replacing what
      // used to be two separate unlocked COUNT round trips.
      const activeAdmins = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(isNull(users.deletedAt), eq(users.role, 'ADMIN'), eq(users.isActive, true)))
        .for('update');
      const targetSet = new Set(targetIds);
      const targetAdminCount = activeAdmins.filter((a) => targetSet.has(a.id)).length;
      if (targetAdminCount > 0) {
        assertAdminCoverageRemains(activeAdmins.length - targetAdminCount);
      }
    }

    const rows = await tx
      .update(users)
      .set({ isActive, updatedAt: new Date() })
      .where(and(inArray(users.id, targetIds), isNull(users.deletedAt)))
      .returning({ id: users.id });
    return rows.map((r) => r.id);
  });

  if (!isActive) {
    await revokeRefreshTokensForUsers(updatedIds);
  }

  logger.info(
    { actorId, targetUserIds: updatedIds, isActive },
    'admin bulk-updated user active status',
  );

  return updatedIds.length;
}

export async function getRecentActivity(limit = 10): Promise<RecentActivityItem[]> {
  const take = Math.min(Math.max(limit, 1), 50);

  const [recentUsers, recentOrders, recentGroups] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(isNull(users.deletedAt))
      .orderBy(desc(users.createdAt))
      .limit(take),
    db
      .select({
        id: orders.id,
        totalCents: orders.totalCents,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(take),
    db
      .select({
        id: groups.id,
        name: groups.name,
        createdAt: groups.createdAt,
      })
      .from(groups)
      .where(isNull(groups.deletedAt))
      .orderBy(desc(groups.createdAt))
      .limit(take),
  ]);

  const items: RecentActivityItem[] = [
    ...recentUsers.map((u) => ({
      type: 'user_registered' as const,
      id: u.id,
      label: `User registriert: ${u.email}`,
      createdAt: u.createdAt,
    })),
    ...recentOrders.map((o) => ({
      type: 'order_created' as const,
      id: o.id,
      label: `Bestellung #${o.id} · ${(Number(o.totalCents) / 100).toFixed(2)} €`,
      createdAt: o.createdAt,
    })),
    ...recentGroups.map((g) => ({
      type: 'group_created' as const,
      id: g.id,
      label: `Group erstellt: ${g.name}`,
      createdAt: g.createdAt,
    })),
  ];

  return items
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, take);
}

export async function listGroupsAdmin(opts: {
  verified?: boolean;
  limit?: number;
  offset?: number;
} = {}) {
  const limit = Math.min(Math.max(opts.limit ?? 20, 1), 100);
  const offset = Math.max(opts.offset ?? 0, 0);
  const conditions: SQL[] = [isNull(groups.deletedAt)];
  if (opts.verified !== undefined) {
    conditions.push(eq(groups.isVerified, opts.verified));
  }
  const where = and(...conditions);

  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        id: groups.id,
        name: groups.name,
        type: groups.type,
        subcategory: groups.subcategory,
        isVerified: groups.isVerified,
        isActive: groups.isActive,
        memberCount: groups.memberCount,
        productCount: groups.productCount,
        createdAt: groups.createdAt,
      })
      .from(groups)
      .where(where)
      .orderBy(desc(groups.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`COUNT(*)::int` }).from(groups).where(where),
  ]);

  return {
    groups: rows,
    total: Number(countRow?.count ?? 0),
    limit,
    offset,
  };
}

export async function setGroupVerified(
  groupId: number,
  isVerified: boolean,
  adminUserId?: number,
) {
  const [updated] = await db
    .update(groups)
    .set({
      isVerified,
      verifiedAt: isVerified ? new Date() : null,
      verifiedBy: isVerified ? (adminUserId ?? null) : null,
      updatedAt: new Date(),
    })
    .where(and(eq(groups.id, groupId), isNull(groups.deletedAt)))
    .returning({
      id: groups.id,
      name: groups.name,
      isVerified: groups.isVerified,
      verifiedAt: groups.verifiedAt,
      verifiedBy: groups.verifiedBy,
    });
  if (!updated) throw new NotFoundError(`Group ${groupId} not found`);
  return updated;
}

// ─── Welle 6 Plan 02: Verification Queue + Moderation ─────────

export interface PendingVerificationItem {
  id: number;
  name: string;
  type: string;
  subcategory: string | null;
  description: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  taxId: string | null;
  businessRegistration: string | null;
  coverImage: string | null;
  profileImage: string | null;
  memberCount: number;
  productCount: number;
  createdAt: Date;
  createdBy: number | null;
  ownerEmail: string | null;
  ownerName: string | null;
  metadata: unknown;
}

export async function listPendingVerifications(
  limit = 20,
  offset = 0,
): Promise<{ items: PendingVerificationItem[]; total: number }> {
  const take = Math.min(Math.max(limit, 1), 100);
  const skip = Math.max(offset, 0);
  const where = and(
    isNull(groups.deletedAt),
    eq(groups.isVerified, false),
    eq(groups.isActive, true),
    eq(groups.type, 'BUSINESS'),
  );

  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        id: groups.id,
        name: groups.name,
        type: groups.type,
        subcategory: groups.subcategory,
        description: groups.description,
        address: groups.address,
        city: groups.city,
        postalCode: groups.postalCode,
        latitude: groups.latitude,
        longitude: groups.longitude,
        taxId: groups.taxId,
        businessRegistration: groups.businessRegistration,
        coverImage: groups.coverImage,
        profileImage: groups.profileImage,
        memberCount: groups.memberCount,
        productCount: groups.productCount,
        createdAt: groups.createdAt,
        createdBy: groups.createdBy,
        metadata: groups.metadata,
        ownerEmail: users.email,
        ownerFirstName: users.firstName,
        ownerLastName: users.lastName,
      })
      .from(groups)
      .leftJoin(users, and(eq(users.id, groups.createdBy), isNull(users.deletedAt)))
      .where(where)
      .orderBy(asc(groups.createdAt))
      .limit(take)
      .offset(skip),
    db.select({ count: sql<number>`COUNT(*)::int` }).from(groups).where(where),
  ]);

  return {
    items: rows.map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type,
      subcategory: r.subcategory,
      description: r.description,
      address: r.address,
      city: r.city,
      postalCode: r.postalCode,
      latitude: r.latitude,
      longitude: r.longitude,
      taxId: r.taxId,
      businessRegistration: r.businessRegistration,
      coverImage: r.coverImage,
      profileImage: r.profileImage,
      memberCount: r.memberCount,
      productCount: r.productCount,
      createdAt: r.createdAt,
      createdBy: r.createdBy,
      ownerEmail: r.ownerEmail,
      ownerName: [r.ownerFirstName, r.ownerLastName].filter(Boolean).join(' ') || null,
      metadata: r.metadata,
    })),
    total: Number(countRow?.count ?? 0),
  };
}

/**
 * Approve or reject a BUSINESS group verification.
 * Notes are stored in groups.metadata.verification (no separate docs table yet).
 * Email/push dispatch is logged as a stub (notify pipeline comes later).
 */
export async function reviewGroupVerification(
  groupId: number,
  adminUserId: number,
  decision: 'approve' | 'reject',
  notes?: string,
) {
  const [group] = await db
    .select()
    .from(groups)
    .where(and(eq(groups.id, groupId), isNull(groups.deletedAt)))
    .limit(1);
  if (!group) throw new NotFoundError(`Group ${groupId} not found`);

  const prevMeta =
    group.metadata && typeof group.metadata === 'object' && !Array.isArray(group.metadata)
      ? (group.metadata as Record<string, unknown>)
      : {};

  const metadata = {
    ...prevMeta,
    verification: {
      decision,
      notes: notes?.trim() || null,
      reviewedAt: new Date().toISOString(),
      reviewedBy: adminUserId,
    },
  };

  const approved = decision === 'approve';
  const [updated] = await db
    .update(groups)
    .set({
      isVerified: approved,
      verifiedAt: approved ? new Date() : null,
      verifiedBy: approved ? adminUserId : null,
      // Reject keeps listing inactive so it leaves the pending queue
      isActive: approved,
      metadata,
      updatedAt: new Date(),
    })
    .where(and(eq(groups.id, groupId), isNull(groups.deletedAt)))
    .returning({
      id: groups.id,
      name: groups.name,
      isVerified: groups.isVerified,
      isActive: groups.isActive,
      verifiedAt: groups.verifiedAt,
      verifiedBy: groups.verifiedBy,
      metadata: groups.metadata,
      createdBy: groups.createdBy,
    });

  if (!updated) throw new NotFoundError(`Group ${groupId} not found`);

  // Stub notify (email/push pipeline not fully wired — log for ops)
  logger.info(
    {
      groupId,
      decision,
      adminUserId,
      ownerId: updated.createdBy,
      notes: notes ?? null,
    },
    `admin verification ${decision} — notify dispatch stub`,
  );

  return updated;
}

export interface AdminProductItem {
  id: number;
  name: string;
  category: string;
  priceCents: number;
  isActive: boolean;
  groupId: number;
  groupName: string;
  createdAt: Date;
}

export async function listProductsAdmin(opts: {
  q?: string;
  isActive?: boolean;
  limit?: number;
  offset?: number;
} = {}) {
  const limit = Math.min(Math.max(opts.limit ?? 20, 1), 100);
  const offset = Math.max(opts.offset ?? 0, 0);
  const conditions: SQL[] = [isNull(products.deletedAt)];
  if (opts.isActive !== undefined) conditions.push(eq(products.isActive, opts.isActive));
  if (opts.q?.trim()) conditions.push(ilike(products.name, `%${escapeLikePattern(opts.q.trim())}%`));
  const where = and(...conditions);

  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        id: products.id,
        name: products.name,
        category: products.category,
        priceCents: products.priceCents,
        isActive: products.isActive,
        groupId: products.groupId,
        groupName: groups.name,
        createdAt: products.createdAt,
      })
      .from(products)
      .innerJoin(groups, eq(groups.id, products.groupId))
      .where(where)
      .orderBy(desc(products.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`COUNT(*)::int` }).from(products).where(where),
  ]);

  return {
    products: rows as AdminProductItem[],
    total: Number(countRow?.count ?? 0),
    limit,
    offset,
  };
}

export async function setProductActive(productId: number, isActive: boolean) {
  const [updated] = await db
    .update(products)
    .set({ isActive, updatedAt: new Date() })
    .where(and(eq(products.id, productId), isNull(products.deletedAt)))
    .returning({
      id: products.id,
      name: products.name,
      isActive: products.isActive,
    });
  if (!updated) throw new NotFoundError(`Product ${productId} not found`);
  return updated;
}

export async function softDeleteProductAdmin(productId: number) {
  const [updated] = await db
    .update(products)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(and(eq(products.id, productId), isNull(products.deletedAt)))
    .returning({ id: products.id });
  if (!updated) throw new NotFoundError(`Product ${productId} not found`);
}

export interface AdminPickupItem {
  id: number;
  name: string;
  addressStreet: string;
  addressCity: string;
  addressZip: string;
  isActive: boolean;
  groupId: number;
  groupName: string;
  latitude: number;
  longitude: number;
  createdAt: Date;
}

export async function listPickupLocationsAdmin(opts: {
  isActive?: boolean;
  limit?: number;
  offset?: number;
} = {}) {
  const limit = Math.min(Math.max(opts.limit ?? 20, 1), 100);
  const offset = Math.max(opts.offset ?? 0, 0);
  const conditions: SQL[] = [];
  if (opts.isActive !== undefined) conditions.push(eq(pickupLocations.isActive, opts.isActive));
  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        id: pickupLocations.id,
        name: pickupLocations.name,
        addressStreet: pickupLocations.addressStreet,
        addressCity: pickupLocations.addressCity,
        addressZip: pickupLocations.addressZip,
        isActive: pickupLocations.isActive,
        groupId: pickupLocations.groupId,
        groupName: groups.name,
        latitude: pickupLocations.latitude,
        longitude: pickupLocations.longitude,
        createdAt: pickupLocations.createdAt,
      })
      .from(pickupLocations)
      .innerJoin(groups, eq(groups.id, pickupLocations.groupId))
      .where(where)
      .orderBy(desc(pickupLocations.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(pickupLocations)
      .where(where),
  ]);

  return {
    locations: rows as AdminPickupItem[],
    total: Number(countRow?.count ?? 0),
    limit,
    offset,
  };
}

export async function setPickupLocationActive(locationId: number, isActive: boolean) {
  const [updated] = await db
    .update(pickupLocations)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(pickupLocations.id, locationId))
    .returning({
      id: pickupLocations.id,
      name: pickupLocations.name,
      isActive: pickupLocations.isActive,
    });
  if (!updated) throw new NotFoundError(`Pickup location ${locationId} not found`);
  return updated;
}
