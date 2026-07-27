/**
 * Group-Stats-Service (Welle 5 Plan 06)
 *
 * Aggregates: Revenue 30d, Order-Count, Product-Count, Customer-Count,
 * Revenue-by-Day (für Charts), Top-Products.
 *
 * Staff-only.
 */
import { db } from '../../db/client.js';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { orders, orderItems, products, userGroups } from '../../db/schema.js';
import { eq, and, sql, gte, desc } from 'drizzle-orm';
import { ForbiddenError } from '../../lib/error.js';
import { createCache } from '../../lib/cache.js';

export interface GroupStats {
  revenue30dCents: number;
  orderCount30d: number;
  productCount: number;
  customerCount: number;
  revenueByDay: Array<{ date: string; cents: number }>;
  topProducts: Array<{ productId: number; productName: string; revenueCents: number; quantity: number }>;
}

export async function getGroupStats(userId: number, groupId: number): Promise<GroupStats> {
  // IDOR-Check: staff
  const [membership] = await db.select().from(userGroups)
    .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId)))
    .limit(1);
  if (!membership || !['OWNER', 'STAFF'].includes(membership.roleInGroup)) {
    throw new ForbiddenError('Staff role required');
  }

  // Cache 5 Min (Welle 9-01) — Stats ändern sich nur bei neuen Bestellungen
  const cache = createCache<GroupStats>({ key: `group-stats:${groupId}`, ttl: 300 });
  const cached = await cache.get();
  if (cached) return cached;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  // Revenue 30d
  const [revenueRow] = await db.select({
    total: sql<number>`COALESCE(SUM(${orders.totalCents}), 0)`.as('total'),
  })
    .from(orders)
    .where(and(
      eq(orders.groupId, groupId),
      gte(orders.createdAt, thirtyDaysAgo),
    ));

  // Order-Count 30d
  const [orderCountRow] = await db.select({
    count: sql<number>`COUNT(*)`.as('count'),
  })
    .from(orders)
    .where(and(
      eq(orders.groupId, groupId),
      gte(orders.createdAt, thirtyDaysAgo),
    ));

  // Product-Count
  const [productCountRow] = await db.select({
    count: sql<number>`COUNT(*)`.as('count'),
  })
    .from(products)
    .where(eq(products.groupId, groupId));

  // Customer-Count (unique consumers in last 30d)
  const [customerCountRow] = await db.select({
    count: sql<number>`COUNT(DISTINCT ${orders.consumerId})`.as('count'),
  })
    .from(orders)
    .where(and(
      eq(orders.groupId, groupId),
      gte(orders.createdAt, thirtyDaysAgo),
    ));

  // Revenue-By-Day
  const revenueByDay = await db.select({
    date: sql<string>`DATE(${orders.createdAt})::text`.as('date'),
    cents: sql<number>`COALESCE(SUM(${orders.totalCents}), 0)`.as('cents'),
  })
    .from(orders)
    .where(and(
      eq(orders.groupId, groupId),
      gte(orders.createdAt, thirtyDaysAgo),
    ))
    .groupBy(sql`DATE(${orders.createdAt})`)
    .orderBy(sql`DATE(${orders.createdAt})`);

  // Top-Products
  const topProducts = await db.select({
    productId: orderItems.productId,
    productName: orderItems.productName,
    revenueCents: sql<number>`SUM(${orderItems.totalCents})`.as('revenue'),
    quantity: sql<number>`SUM(${orderItems.quantity})`.as('quantity'),
  })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(
      eq(orders.groupId, groupId),
      gte(orders.createdAt, thirtyDaysAgo),
    ))
    .groupBy(orderItems.productId, orderItems.productName)
    .orderBy(desc(sql`SUM(${orderItems.totalCents})`))
    .limit(5);

  return {
    revenue30dCents: Number(revenueRow?.total ?? 0),
    orderCount30d: Number(orderCountRow?.count ?? 0),
    productCount: Number(productCountRow?.count ?? 0),
    customerCount: Number(customerCountRow?.count ?? 0),
    revenueByDay: revenueByDay.map((r) => ({ date: r.date, cents: Number(r.cents) })),
    topProducts: topProducts.map((p) => ({
      productId: p.productId,
      productName: p.productName,
      revenueCents: Number(p.revenueCents),
      quantity: Number(p.quantity),
    })),
  };
}
