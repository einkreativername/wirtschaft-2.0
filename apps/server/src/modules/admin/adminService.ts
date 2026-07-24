/**
 * Admin-Service (Welle 6 Plan 01)
 *
 * Platform-Stats + User-Management. Alle Public-Methods setzen ADMIN-Rolle voraus
 * (Enforcement in Routes via requireRole('ADMIN'); Service ist die Daten-Schicht).
 */
import { and, asc, desc, eq, gte, ilike, inArray, isNull, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { groups, orders, users, type User } from '../../db/schema.js';
import { NotFoundError, BadRequestError } from '../../lib/error.js';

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
    const q = `%${opts.q.trim()}%`;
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
): Promise<AdminUserListItem> {
  await getUserAdmin(userId);

  if (data.role !== undefined) {
    const allowed = ['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN'];
    if (!allowed.includes(data.role)) {
      throw new BadRequestError(`Invalid role: ${data.role}`);
    }
  }

  const [updated] = await db
    .update(users)
    .set({
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      ...(data.role !== undefined ? { role: data.role } : {}),
      ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
      ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
      ...(data.onboarded !== undefined ? { onboarded: data.onboarded } : {}),
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning();

  if (!updated) throw new NotFoundError(`User ${userId} not found`);
  return toListItem(updated);
}

export async function softDeleteUserAdmin(userId: number): Promise<void> {
  await getUserAdmin(userId);
  await db
    .update(users)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(eq(users.id, userId));
}

export async function bulkSetActive(userIds: number[], isActive: boolean): Promise<number> {
  if (userIds.length === 0) return 0;
  const updated = await db
    .update(users)
    .set({ isActive, updatedAt: new Date() })
    .where(and(inArray(users.id, userIds), isNull(users.deletedAt)))
    .returning({ id: users.id });
  return updated.length;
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

export async function setGroupVerified(groupId: number, isVerified: boolean) {
  const [updated] = await db
    .update(groups)
    .set({
      isVerified,
      verifiedAt: isVerified ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(and(eq(groups.id, groupId), isNull(groups.deletedAt)))
    .returning({
      id: groups.id,
      name: groups.name,
      isVerified: groups.isVerified,
      verifiedAt: groups.verifiedAt,
    });
  if (!updated) throw new NotFoundError(`Group ${groupId} not found`);
  return updated;
}
