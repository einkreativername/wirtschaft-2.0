/**
 * reviewService (Welle 7 Plan 02)
 *
 * Produkt-Bewertungen (1-5 Sterne) von Consumern.
 * - Nur Käufer können bewerten (verified-purchase via order_id FK)
 * - Order muss COMPLETED sein
 * - Nur 1 Review pro (product, user, order) Kombination
 * - IDOR-safe: User kann nur eigene Bestellungen reviewen
 */
import { db, dbRead } from '../../db/client.js';
import { reviews, orders, orderItems, products } from '../../db/schema.js';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { BadRequestError, NotFoundError, ForbiddenError, ConflictError } from '../../lib/error.js';
import { z } from 'zod';
import { createCache } from '../../lib/cache.js';

export const createReviewSchema = z.object({
  productId: z.number().int().positive(),
  orderId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  body: z.string().max(2000).optional(),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

export interface ReviewWithUser {
  id: number;
  productId: number;
  userId: number;
  rating: number;
  title: string | null;
  body: string | null;
  createdAt: Date;
  userFirstName: string | null;
  userLastName: string | null;
  // Welle 11 #11-8: helpful-count (aus LEFT JOIN mit Aggregate)
  helpfulCount?: number;
}

export interface ProductRating {
  productId: number;
  reviewCount: number;
  avgRating: number;
  minRating: number;
  maxRating: number;
  count5: number;
  count4: number;
  count3: number;
  count2: number;
  count1: number;
}

export async function getReviewById(id: number) {
  const [row] = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.id, id), isNull(reviews.deletedAt)))
    .limit(1);
  if (!row) throw new NotFoundError(`Review ${id} not found`);
  return row;
}

export const reviewService = {
  /**
   * Erstellt ein Review für ein gekauftes Produkt.
   * Prüfungen:
   * 1. Order gehört zum User
   * 2. Order ist COMPLETED
   * 3. Produkt war Teil der Order
   * 4. Noch kein Review für diese product+order
   * 5. Rating 1-5 (von Zod)
   */
  async create(userId: number, input: CreateReviewInput) {
    const validated = createReviewSchema.parse(input);

    // 1. Order existiert + gehört User
    const [order] = await db.select().from(orders).where(eq(orders.id, validated.orderId));
    if (!order) throw new NotFoundError('Order not found');
    if (order.consumerId !== userId) throw new ForbiddenError('Not your order');

    // 2. Order muss COMPLETED sein
    if (order.status !== 'COMPLETED') {
      throw new BadRequestError('Order is not completed yet');
    }

    // 3. Produkt war Teil der Order
    const [orderItem] = await db
      .select()
      .from(orderItems)
      .where(and(eq(orderItems.orderId, validated.orderId), eq(orderItems.productId, validated.productId)));
    if (!orderItem) {
      throw new BadRequestError('Product was not part of this order');
    }

    // 4. Produkt existiert
    const [product] = await db.select().from(products).where(eq(products.id, validated.productId));
    if (!product) throw new NotFoundError('Product not found');

    // 5. Noch kein Review (soft-deleted zählt nicht)
    const [existing] = await db
      .select()
      .from(reviews)
      .where(
        and(
          eq(reviews.productId, validated.productId),
          eq(reviews.userId, userId),
          eq(reviews.orderId, validated.orderId),
          isNull(reviews.deletedAt),
        ),
      );
    if (existing) {
      throw new ConflictError('You already reviewed this product for this order');
    }

    // 6. Insert
    const [created] = await db
      .insert(reviews)
      .values({
        productId: validated.productId,
        userId,
        orderId: validated.orderId,
        rating: validated.rating,
        title: validated.title ?? null,
        body: validated.body ?? null,
      })
      .returning();

    // 7. Cache-Invalidation (Welle 9-01)
    const { createCache } = await import('../../lib/cache.js');
    const ratingCache = createCache({ key: `product-rating:${validated.productId}`, ttl: 60 });
    await ratingCache.invalidate();

    return created;
  },

  /**
   * Listet alle Reviews für ein Produkt (paginiert).
   */
  async listForProduct(
    productId: number,
    page = 1,
    limit = 10,
    sort: 'newest' | 'helpful' = 'newest',
  ): Promise<{ items: ReviewWithUser[]; total: number }> {
    const offset = (page - 1) * limit;
    const orderByClause =
      sort === 'helpful'
        ? sql`ORDER BY "helpfulCount" DESC NULLS LAST, r.created_at DESC`
        : sql`ORDER BY r.created_at DESC`;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw SQL row
    const itemsResult: any = await dbRead.execute(sql`
      SELECT
        r.id, r.product_id AS "productId", r.user_id AS "userId",
        r.rating, r.title, r.body, r.created_at AS "createdAt",
        u.first_name AS "userFirstName", u.last_name AS "userLastName",
        COALESCE(hv.cnt, 0)::INTEGER AS "helpfulCount"
      FROM wirtschaft2.reviews r
      JOIN wirtschaft2.users u ON u.id = r.user_id
      LEFT JOIN (
        SELECT review_id, COUNT(*) AS cnt
        FROM wirtschaft2.review_helpful_votes
        GROUP BY review_id
      ) hv ON hv.review_id = r.id
      WHERE r.product_id = ${productId} AND r.deleted_at IS NULL
      ${orderByClause}
      LIMIT ${limit} OFFSET ${offset}
    `);
    const rawItems = Array.isArray(itemsResult) ? itemsResult : (itemsResult.rows ?? []);
    const items = rawItems.map((row: ReviewWithUser) => ({
      ...row,
      id: Number(row.id),
      productId: Number(row.productId),
      userId: Number(row.userId),
      rating: Number(row.rating),
      helpfulCount: Number(row.helpfulCount ?? 0),
    }));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw SQL row
    const totalResult: any = await dbRead.execute(sql`
      SELECT COUNT(*)::INTEGER AS count
      FROM wirtschaft2.reviews
      WHERE product_id = ${productId} AND deleted_at IS NULL
    `);
    const totalArr = Array.isArray(totalResult) ? totalResult : (totalResult.rows ?? []);

    return {
      items,
      total: totalArr[0]?.count ?? 0,
    };
  },

  /**
   * Aggregate-Ratings für ein Produkt (avg, count, distribution).
   * Cached 60s in Redis (Welle 9-01).
   */
  async getProductRating(productId: number): Promise<ProductRating | null> {
    const cache = createCache<ProductRating | null>({ key: `product-rating:${productId}`, ttl: 60 });
    const cached = await cache.get();
    if (cached !== null) return cached;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw SQL row
    const result: any = await dbRead.execute(sql`
      SELECT * FROM wirtschaft2.product_ratings WHERE product_id = ${productId}
    `);
    const row = Array.isArray(result) ? result[0] : result.rows?.[0];
    if (!row) {
      await cache.set(null);
      return null;
    }
    const rating: ProductRating = {
      productId: Number(row.product_id),
      reviewCount: Number(row.review_count),
      avgRating: Number(row.avg_rating),
      minRating: row.min_rating,
      maxRating: row.max_rating,
      count5: Number(row.count_5),
      count4: Number(row.count_4),
      count3: Number(row.count_3),
      count2: Number(row.count_2),
      count1: Number(row.count_1),
    };
    await cache.set(rating);
    return rating;
  },

  /**
   * Reviews des Users (für Profile-Page).
   */
  async listForUser(userId: number, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw SQL row
    const result: any = await dbRead.execute(sql`
      SELECT
        r.id, r.product_id AS "productId", r.rating, r.title, r.body,
        r.created_at AS "createdAt", p.name AS "productName",
        p.group_id AS "groupId", g.name AS "groupName"
      FROM wirtschaft2.reviews r
      JOIN wirtschaft2.products p ON p.id = r.product_id
      JOIN wirtschaft2.groups g ON g.id = p.group_id
      WHERE r.user_id = ${userId} AND r.deleted_at IS NULL
      ORDER BY r.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `);
    return Array.isArray(result) ? result : (result.rows ?? []);
  },

  /**
   * Löscht ein Review (nur Owner oder Admin).
   */
  async delete(userId: number, reviewId: number, isAdmin = false) {
    const [review] = await dbRead.select().from(reviews).where(eq(reviews.id, reviewId));
    if (!review) throw new NotFoundError('Review not found');
    if (review.userId !== userId && !isAdmin) throw new ForbiddenError('Not your review');
    if (review.deletedAt) throw new BadRequestError('Review already deleted');

    await db.update(reviews).set({ deletedAt: new Date() }).where(eq(reviews.id, reviewId));
  },
};
