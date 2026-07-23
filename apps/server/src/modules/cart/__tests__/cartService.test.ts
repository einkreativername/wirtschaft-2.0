import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, userGroups, products, carts, cartItems } = await import('../../../db/schema.js');

const cartServiceModule = await import('../cartService.js');
const { addItemToCart, getOrCreateActiveCart, updateCartItem,  clearCart, listCartItems } = cartServiceModule;
// const { CartNotFoundError, CartForbiddenError, CartBadRequestError } = cartServiceModule;

async function cleanup() {
  // Reihenfolge wichtig wegen FK-Constraints
  await db.delete(cartItems);
  await db.delete(carts);
  await db.delete(userGroups);
  await db.delete(products).where(eq(products.name, 'Cart-Test-Apfel'));
  await db.delete(products).where(eq(products.name, 'Cart-Test-Birne'));
  await db.delete(products).where(eq(products.name, 'Cart-Test-Andere-Group'));
  await db.delete(groups).where(eq(groups.name, 'Cart-Test-Hof'));
  await db.delete(groups).where(eq(groups.name, 'Cart-Test-Hof-2'));
  await db.delete(users).where(eq(users.email, 'cart-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'cart-test-2@wirtschaft.local'));
}

async function setupTestData() {
  // User 1
  const [user1] = await db.insert(users).values({
    email: 'cart-test@wirtschaft.local',
    firstName: 'Cart',
    lastName: 'Test',
  }).returning();

  // Group
  const [group] = await db.insert(groups).values({
    name: 'Cart-Test-Hof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    createdBy: user1.id,
  }).returning();

  await db.insert(userGroups).values({
    userId: user1.id,
    groupId: group.id,
    roleInGroup: 'OWNER',
    isPrimary: true,
  });

  // 2 Products
  const [product1] = await db.insert(products).values({
    groupId: group.id,
    name: 'Cart-Test-Apfel',
    description: 'Test-Apfel',
    category: 'OBST',
    unit: 'kg',
    priceCents: 500,
    stockQuantity: 100,
    isActive: true,
    createdBy: user1.id,
  }).returning();

  const [product2] = await db.insert(products).values({
    groupId: group.id,
    name: 'Cart-Test-Birne',
    description: 'Test-Birne',
    category: 'OBST',
    unit: 'kg',
    priceCents: 700,
    stockQuantity: 50,
    isActive: true,
    createdBy: user1.id,
  }).returning();

  // Second user for IDOR tests
  const [user2] = await db.insert(users).values({
    email: 'cart-test-2@wirtschaft.local',
    firstName: 'Cart2',
    lastName: 'Test',
  }).returning();

  return { user1, user2, group, product1, product2 };
}

describe('cartService', () => {
  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
  });

  describe('addItemToCart', () => {
    it('creates a new cart for a user with no active cart', async () => {
      const { user1, product1 } = await setupTestData();

      const item = await addItemToCart(user1.id, { productId: product1.id, quantity: 2 });

      expect(item).toBeDefined();
      expect(item.productId).toBe(product1.id);
      expect(item.quantity).toBe(2);
      expect(item.unitPriceCents).toBe(500);

      // Verify cart was created
      const cart = await getOrCreateActiveCart(user1.id);
      expect(cart).not.toBeNull();
      expect(cart!.groupId).toBe(product1.groupId);
    });

    it('increments quantity when adding same product twice', async () => {
      const { user1, product1 } = await setupTestData();

      await addItemToCart(user1.id, { productId: product1.id, quantity: 2 });
      const item2 = await addItemToCart(user1.id, { productId: product1.id, quantity: 3 });

      expect(item2.quantity).toBe(5);
    });

    it('throws BadRequest when product is from different group than cart', async () => {
      const { user1, product1 } = await setupTestData();
      await addItemToCart(user1.id, { productId: product1.id, quantity: 1 });

      // Create second group + product
      const [group2] = await db.insert(groups).values({
        name: 'Cart-Test-Hof-2',
        type: 'BUSINESS',
        subcategory: 'HANDWERK',
        createdBy: user1.id,
      }).returning();
      const [product2] = await db.insert(products).values({
        groupId: group2.id,
        name: 'Cart-Test-Andere-Group',
        category: 'SONSTIGE',
        unit: 'stueck',
        priceCents: 1000,
        stockQuantity: 10,
        isActive: true,
        createdBy: user1.id,
      }).returning();

      await expect(
        addItemToCart(user1.id, { productId: product2.id, quantity: 1 })
      ).rejects.toThrow(/different group/);
    });

    it('throws BadRequest when stock is insufficient', async () => {
      const { user1, product1 } = await setupTestData();

      await expect(
        addItemToCart(user1.id, { productId: product1.id, quantity: 200 })
      ).rejects.toThrow(/Insufficient stock/);
    });

    it('throws NotFound for non-existent product', async () => {
      const { user1 } = await setupTestData();

      await expect(
        addItemToCart(user1.id, { productId: 999999, quantity: 1 })
      ).rejects.toThrow(/Product not found/);
    });
  });

  describe('updateCartItem', () => {
    it('updates quantity successfully', async () => {
      const { user1, product1 } = await setupTestData();
      const item = await addItemToCart(user1.id, { productId: product1.id, quantity: 1 });

      const updated = await updateCartItem(user1.id, item.id, 5);
      expect(updated!.quantity).toBe(5);
    });

    it('deletes item when quantity is 0', async () => {
      const { user1, product1 } = await setupTestData();
      const item = await addItemToCart(user1.id, { productId: product1.id, quantity: 1 });

      const result = await updateCartItem(user1.id, item.id, 0);
      expect(result).toBeNull();

      const items = await listCartItems(user1.id);
      expect(items.items).toHaveLength(0);
    });

    it('throws Forbidden when user does not own the cart', async () => {
      const { user1, user2, product1 } = await setupTestData();
      const item = await addItemToCart(user1.id, { productId: product1.id, quantity: 1 });

      await expect(
        updateCartItem(user2.id, item.id, 5)
      ).rejects.toThrow(/Not your cart/);
    });
  });

  describe('clearCart', () => {
    it('marks cart as ABANDONED and removes items', async () => {
      const { user1, product1 } = await setupTestData();
      await addItemToCart(user1.id, { productId: product1.id, quantity: 2 });

      await clearCart(user1.id);

      const cart = await getOrCreateActiveCart(user1.id);
      expect(cart).toBeNull();
    });
  });
});
