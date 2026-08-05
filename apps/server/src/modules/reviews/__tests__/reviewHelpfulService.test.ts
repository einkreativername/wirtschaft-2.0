/**
 * reviewHelpfulService Tests (Welle 11 #11-8)
 *
 * Happy-Path: toggle insert/delete, count, owner-block
 * Hinweis: nutzt die gleiche DB-Connection wie reviewService.test.ts
 * — der Cleanup-Hook in afterAll() räumt alle Test-User auf.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../../db/client.js';
import { users, groups, products, orders, orderItems, reviews } from '../../../db/schema.js';
import { eq, sql } from 'drizzle-orm';
import {
  reviewService,
  getReviewById,
} from '../reviewService.js';
import {
  toggleHelpful,
  countHelpful,
  userHasVoted,
  getHelpfulBulk,
} from '../reviewHelpfulService.js';

let ownerId: number;
let voter1Id: number;
let voter2Id: number;
let productId: number;
let orderId: number;
let reviewId: number;

beforeAll(async () => {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const [owner] = await db
    .insert(users)
    .values({
      email: `helpful-owner-${stamp}@test.local`,
      role: 'CONSUMER',
      firstName: 'Helpful',
      lastName: 'Owner',
    })
    .returning();
  ownerId = owner.id;
  const [v1] = await db
    .insert(users)
    .values({
      email: `helpful-v1-${stamp}@test.local`,
      role: 'CONSUMER',
      firstName: 'Voter',
      lastName: 'One',
    })
    .returning();
  voter1Id = v1.id;
  const [v2] = await db
    .insert(users)
    .values({
      email: `helpful-v2-${stamp}@test.local`,
      role: 'CONSUMER',
      firstName: 'Voter',
      lastName: 'Two',
    })
    .returning();
  voter2Id = v2.id;

  const [group] = await db
    .insert(groups)
    .values({
      name: `Helpful Group ${stamp}`,
      type: 'BUSINESS',
      subcategory: 'LANDWIRTSCHAFT',
      createdBy: ownerId,
    })
    .returning();
  const [product] = await db
    .insert(products)
    .values({
      groupId: group.id,
      name: `Helpful Product ${stamp}`,
      category: 'OBST',
      unit: 'kg',
      priceCents: 500,
      stockQuantity: 10,
      isActive: true,
      createdBy: ownerId,
    })
    .returning();
  productId = product.id;

  const [order] = await db
    .insert(orders)
    .values({
      consumerId: ownerId,
      groupId: group.id,
      status: 'COMPLETED',
      totalCents: 500,
      subtotalCents: 500,
      platformFeeCents: 0,
      currency: 'EUR',
      billingAddress: { name: 'Test', street: 'X', city: 'Y', zip: '12345', country: 'DE' },
    })
    .returning();
  orderId = order.id;
  await db.insert(orderItems).values({
    orderId: order.id,
    productId: product.id,
    productName: product.name,
    quantity: 1,
    unitPriceCents: 500,
    totalCents: 500,
  });
});

afterAll(async () => {
  await db.execute(sql`DELETE FROM wirtschaft2.review_helpful_votes WHERE review_id IN (SELECT id FROM wirtschaft2.reviews WHERE product_id = ${productId})`);
  await db.delete(reviews).where(eq(reviews.productId, productId));
  await db.delete(orderItems).where(eq(orderItems.orderId, orderId));
  await db.delete(orders).where(eq(orders.id, orderId));
  await db.delete(products).where(eq(products.id, productId));
  await db.delete(groups).where(eq(groups.createdBy, ownerId));
  await db.delete(users).where(eq(users.id, ownerId));
  await db.delete(users).where(eq(users.id, voter1Id));
  await db.delete(users).where(eq(users.id, voter2Id));
});

beforeEach(async () => {
  // Cleanup old review
  await db.execute(sql`DELETE FROM wirtschaft2.review_helpful_votes WHERE review_id IN (SELECT id FROM wirtschaft2.reviews WHERE product_id = ${productId})`);
  await db.delete(reviews).where(eq(reviews.productId, productId));
  reviewId = (await reviewService.create(ownerId, {
    productId,
    orderId,
    rating: 5,
    title: 'Tolle Ware',
  })).id;
});

describe('toggleHelpful (Welle 11 #11-8)', () => {
  it('inserts vote on first toggle, deletes on second', async () => {
    const r1 = await toggleHelpful(reviewId, voter1Id);
    expect(r1.helpful).toBe(true);
    expect(r1.count).toBe(1);
    expect(await countHelpful(reviewId)).toBe(1);
    expect(await userHasVoted(reviewId, voter1Id)).toBe(true);

    const r2 = await toggleHelpful(reviewId, voter1Id);
    expect(r2.helpful).toBe(false);
    expect(r2.count).toBe(0);
    expect(await userHasVoted(reviewId, voter1Id)).toBe(false);
  });

  it('counts multiple voters independently', async () => {
    await toggleHelpful(reviewId, voter1Id);
    await toggleHelpful(reviewId, voter2Id);
    expect(await countHelpful(reviewId)).toBe(2);
    expect(await userHasVoted(reviewId, voter1Id)).toBe(true);
    expect(await userHasVoted(reviewId, voter2Id)).toBe(true);
  });

  it('rejects when owner tries to mark own review', async () => {
    await expect(toggleHelpful(reviewId, ownerId)).rejects.toThrow(
      /Eigene Reviews/,
    );
  });

  it('throws NotFound on missing review', async () => {
    await expect(toggleHelpful(99999999, voter1Id)).rejects.toThrow(/nicht gefunden/);
  });
});

describe('getHelpfulBulk', () => {
  it('returns 0 for unknown reviews', async () => {
    const result = await getHelpfulBulk([99999997, 99999998], voter1Id);
    expect(result.get(99999997)).toEqual({ count: 0, voted: false });
    expect(result.get(99999998)).toEqual({ count: 0, voted: false });
  });

  it('returns counts + voted state', async () => {
    await toggleHelpful(reviewId, voter1Id);
    await toggleHelpful(reviewId, voter2Id);
    const result = await getHelpfulBulk([reviewId], voter1Id);
    expect(result.get(reviewId)).toEqual({ count: 2, voted: true });
  });
});

describe('listForProduct with sort=helpful (Welle 11 #11-8)', () => {
  it('orders by helpful_count desc when sort=helpful', async () => {
    // Voter1 markiert das aktuelle Review
    await toggleHelpful(reviewId, voter1Id);
    const result = await reviewService.listForProduct(productId, 1, 10, 'helpful');
    expect(result.items[0]?.id).toBe(reviewId);
    expect(result.items[0]?.helpfulCount).toBe(1);
  });

  it('orders by created_at desc when sort=newest', async () => {
    const result = await reviewService.listForProduct(productId, 1, 10, 'newest');
    expect(result.items[0]?.id).toBe(reviewId);
    // helpfulCount ist 0 (vorher zurückgesetzt)
    expect(result.items[0]?.helpfulCount).toBe(0);
  });
});

describe('getReviewById', () => {
  it('returns review by id', async () => {
    const r = await getReviewById(reviewId);
    expect(r.id).toBe(reviewId);
  });

  it('throws NotFound for deleted review', async () => {
    await expect(getReviewById(99999996)).rejects.toThrow(/not found/);
  });
});
