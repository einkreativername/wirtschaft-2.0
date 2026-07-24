/**
 * reviewService Tests (Welle 7 Plan 02)
 */
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq, sql } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, userGroups, products, orders, orderItems, reviews } = await import('../../../db/schema.js');
const { reviewService } = await import('../reviewService.js');

async function cleanup() {
  await db.execute(sql`
    DELETE FROM wirtschaft2.reviews WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'review-test%');
    DELETE FROM wirtschaft2.order_items WHERE order_id IN (SELECT id FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'review-test%'));
    DELETE FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'review-test%');
    DELETE FROM wirtschaft2.products WHERE name LIKE 'ReviewTest%';
    DELETE FROM wirtschaft2.user_groups WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'review-test%');
    DELETE FROM wirtschaft2.groups WHERE name LIKE 'ReviewTest%';
    DELETE FROM wirtschaft2.users WHERE email LIKE 'review-test%';
  `);
}

async function setupOrder({ completed = true }: { completed?: boolean } = {}) {
  const [user] = await db.insert(users).values({
    email: 'review-test@wirtschaft.local',
    firstName: 'Review',
    lastName: 'Test',
  }).returning();

  const [producer] = await db.insert(users).values({
    email: 'review-test-producer@wirtschaft.local',
    firstName: 'Prod',
    lastName: 'Test',
  }).returning();

  const [group] = await db.insert(groups).values({
    name: 'ReviewTest Hof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    createdBy: producer.id,
  } as any).returning();

  const [product] = await db.insert(products).values({
    groupId: group.id,
    name: 'ReviewTest Apfel',
    category: 'OBST',
    unit: 'kg',
    priceCents: 500,
    stockQuantity: 100,
    isActive: true,
    createdBy: producer.id,
  } as any).returning();

  const [order] = await db.insert(orders).values({
    consumerId: user.id,
    groupId: group.id,
    status: completed ? 'COMPLETED' : 'CONFIRMED',
    subtotalCents: 500,
    totalCents: 525,
    platformFeeCents: 25,
    currency: 'EUR',
    billingAddress: { name: 'Test', street: 'Str 1', city: 'Konstanz', zip: '78462', country: 'DE' },
  } as any).returning();

  await db.insert(orderItems).values({
    orderId: order.id,
    productId: product.id,
    productName: 'ReviewTest Apfel',
    quantity: 1,
    unitPriceCents: 500,
    totalCents: 500,
  });

  return { user, producer, group, product, order };
}

describe('reviewService', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  describe('create', () => {
    it('creates a review for completed order', async () => {
      const { user, product, order } = await setupOrder({ completed: true });
      const review = await reviewService.create(user.id, {
        productId: product.id,
        orderId: order.id,
        rating: 5,
        title: 'Super!',
        body: 'Sehr lecker',
      });
      expect(review).toBeDefined();
      expect(review.rating).toBe(5);
      expect(review.userId).toBe(user.id);
    });

    it('rejects review for non-completed order', async () => {
      const { user, product, order } = await setupOrder({ completed: false });
      await expect(reviewService.create(user.id, {
        productId: product.id,
        orderId: order.id,
        rating: 5,
      })).rejects.toThrow(/not completed/i);
    });

    it('rejects review for order not owned by user (IDOR)', async () => {
      const { product, order } = await setupOrder({ completed: true });
      const [otherUser] = await db.insert(users).values({
        email: 'review-test-other@wirtschaft.local',
      }).returning();
      await expect(reviewService.create(otherUser.id, {
        productId: product.id,
        orderId: order.id,
        rating: 5,
      })).rejects.toThrow(/not your order/i);
    });

    it('rejects review for product not in order', async () => {
      const { user, order, group } = await setupOrder({ completed: true });
      // Erzeuge ein anderes Produkt (in der gleichen Group, aber NICHT in der Order)
      const [otherProduct] = await db.insert(products).values({
        groupId: group.id,
        name: 'ReviewTest Ananas',
        category: 'OBST',
        unit: 'kg',
        priceCents: 500,
        stockQuantity: 1,
        isActive: true,
        createdBy: user.id,
      } as any).returning();
      await expect(reviewService.create(user.id, {
        productId: otherProduct.id,
        orderId: order.id,
        rating: 4,
      })).rejects.toThrow(/not part of this order/i);
    });

    it('rejects duplicate review for same order+product', async () => {
      const { user, product, order } = await setupOrder({ completed: true });
      await reviewService.create(user.id, {
        productId: product.id,
        orderId: order.id,
        rating: 5,
      });
      await expect(reviewService.create(user.id, {
        productId: product.id,
        orderId: order.id,
        rating: 4,
      })).rejects.toThrow(/already reviewed/i);
    });

    it('rejects rating out of range (Zod)', async () => {
      const { user, product, order } = await setupOrder({ completed: true });
      await expect(reviewService.create(user.id, {
        productId: product.id,
        orderId: order.id,
        rating: 6, // invalid
      })).rejects.toThrow();
    });
  });

  describe('listForProduct', () => {
    it('returns paginated reviews', async () => {
      const { user, product, order } = await setupOrder();
      await reviewService.create(user.id, {
        productId: product.id, orderId: order.id, rating: 5, body: 'Top!',
      });
      const result = await reviewService.listForProduct(product.id, 1, 10);
      expect(result.items.length).toBe(1);
      expect(result.items[0].rating).toBe(5);
      expect(result.items[0].userFirstName).toBe('Review');
    });
  });

  describe('getProductRating', () => {
    it('returns null for product with no reviews', async () => {
      const rating = await reviewService.getProductRating(999999);
      expect(rating).toBeNull();
    });

    it('returns aggregate after review', async () => {
      const { user, product, order } = await setupOrder();
      await reviewService.create(user.id, {
        productId: product.id, orderId: order.id, rating: 4, body: 'Gut',
      });
      const rating = await reviewService.getProductRating(product.id);
      expect(rating).toBeDefined();
      expect(rating!.reviewCount).toBe(1);
      expect(rating!.avgRating).toBe(4);
      expect(rating!.count4).toBe(1);
    });
  });

  describe('delete', () => {
    it('soft-deletes own review', async () => {
      const { user, product, order } = await setupOrder();
      const review = await reviewService.create(user.id, {
        productId: product.id, orderId: order.id, rating: 5,
      });
      await reviewService.delete(user.id, review.id);
      const rating = await reviewService.getProductRating(product.id);
      expect(rating).toBeNull();
    });

    it('rejects delete by non-owner non-admin', async () => {
      const { user, product, order } = await setupOrder();
      const review = await reviewService.create(user.id, {
        productId: product.id, orderId: order.id, rating: 5,
      });
      const [other] = await db.insert(users).values({
        email: 'review-test-notowner@wirtschaft.local',
      }).returning();
      await expect(reviewService.delete(other.id, review.id, false)).rejects.toThrow(/not your review/i);
    });
  });
});
