import { db } from '../../db/client.js';
import { carts, cartItems, products } from '../../db/schema.js';
import { eq, and, isNull } from 'drizzle-orm';
import { z } from 'zod';

// Domain-Errors (lokal)
export class CartNotFoundError extends Error {
  constructor(message = 'Cart item not found') {
    super(message);
    this.name = 'CartNotFoundError';
  }
}
export class CartForbiddenError extends Error {
  constructor(message = 'Not your cart') {
    super(message);
    this.name = 'CartForbiddenError';
  }
}
export class CartBadRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CartBadRequestError';
  }
}

const addItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().positive(),
});

export type AddItemInput = z.infer<typeof addItemSchema>;

/**
 * Liefert den aktiven Cart des Users oder null.
 */
export async function getOrCreateActiveCart(userId: number) {
  const existing = await db.select()
    .from(carts)
    .where(and(eq(carts.userId, userId), eq(carts.status, 'ACTIVE')))
    .limit(1);
  return existing[0] ?? null;
}

/**
 * Fügt ein Produkt zum aktiven Cart hinzu (oder erstellt neuen Cart).
 * - Single-Producer: Cart kann nur Produkte von 1 Group enthalten
 * - Snapshot des unit_price beim Add
 * - IDOR-safe: nur authenticated user
 */
export async function addItemToCart(userId: number, input: AddItemInput) {
  // 1. Verify product exists + available
  const [product] = await db.select()
    .from(products)
    .where(and(
      eq(products.id, input.productId),
      isNull(products.deletedAt),
    ))
    .limit(1);
  if (!product) throw new CartNotFoundError('Product not found');
  if (!product.isActive) throw new CartBadRequestError('Product is not available');
  if (product.stockQuantity < input.quantity) {
    throw new CartBadRequestError(`Insufficient stock: only ${product.stockQuantity} available`);
  }

  // 2. Get-or-create active cart
  let cart = await getOrCreateActiveCart(userId);
  if (!cart) {
    const [created] = await db.insert(carts)
      .values({ userId, groupId: product.groupId, status: 'ACTIVE' })
      .returning();
    cart = created;
  } else if (cart.groupId !== product.groupId) {
    throw new CartBadRequestError('Cart contains items from a different group. Clear cart first.');
  }

  // 3. Add or increment item
  const [existing] = await db.select()
    .from(cartItems)
    .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, input.productId)))
    .limit(1);

  if (existing) {
    const newQty = existing.quantity + input.quantity;
    if (product.stockQuantity < newQty) {
      throw new CartBadRequestError(`Insufficient stock: only ${product.stockQuantity} available`);
    }
    const [updated] = await db.update(cartItems)
      .set({ quantity: newQty, updatedAt: new Date() })
      .where(eq(cartItems.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await db.insert(cartItems)
    .values({
      cartId: cart.id,
      productId: input.productId,
      quantity: input.quantity,
      unitPriceCents: product.priceCents,
    })
    .returning();
  return created;
}

/**
 * Aktualisiert die Quantity eines Cart-Items.
 * - quantity=0 löscht das Item
 * - Verifiziert User-Ownership (IDOR-safe)
 */
export async function updateCartItem(userId: number, itemId: number, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new CartBadRequestError('Quantity must be a non-negative integer');
  }

  // IDOR-safe: load item with cart-ownership-check
  const [item] = await db.select({
    cart: carts,
    cartItem: cartItems,
  })
    .from(cartItems)
    .innerJoin(carts, eq(carts.id, cartItems.cartId))
    .where(eq(cartItems.id, itemId))
    .limit(1);

  if (!item) throw new CartNotFoundError('Cart item not found');
  if (item.cart.userId !== userId) {
    throw new CartForbiddenError('Not your cart');
  }
  if (item.cart.status !== 'ACTIVE') {
    throw new CartBadRequestError('Cart is not active');
  }

  // Delete if quantity=0
  if (quantity === 0) {
    await db.delete(cartItems).where(eq(cartItems.id, itemId));
    return null;
  }

  // Verify stock
  const [product] = await db.select()
    .from(products)
    .where(eq(products.id, item.cartItem.productId))
    .limit(1);
  if (!product) throw new CartNotFoundError('Product not found');
  if (product.stockQuantity < quantity) {
    throw new CartBadRequestError(`Insufficient stock: only ${product.stockQuantity} available`);
  }

  const [updated] = await db.update(cartItems)
    .set({ quantity, updatedAt: new Date() })
    .where(eq(cartItems.id, itemId))
    .returning();
  return updated;
}

/**
 * Entfernt ein Cart-Item (setzt quantity=0).
 */
export async function removeCartItem(userId: number, itemId: number) {
  return updateCartItem(userId, itemId, 0);
}

/**
 * Leert den aktiven Cart (markiert als ABANDONED).
 */
export async function clearCart(userId: number) {
  const cart = await getOrCreateActiveCart(userId);
  if (!cart) return;
  await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
  await db.update(carts)
    .set({ status: 'ABANDONED', updatedAt: new Date() })
    .where(eq(carts.id, cart.id));
}

/**
 * Listet alle Items im aktiven Cart mit Product-Info und Total.
 */
export async function listCartItems(userId: number) {
  const cart = await getOrCreateActiveCart(userId);
  if (!cart) {
    return { cart: null, items: [], totalCents: 0 };
  }

  const items = await db.select({
    id: cartItems.id,
    productId: cartItems.productId,
    productName: products.name,
    productImageUrl: products.imageUrl,
    quantity: cartItems.quantity,
    unitPriceCents: cartItems.unitPriceCents,
    groupId: products.groupId,
  })
    .from(cartItems)
    .innerJoin(products, eq(products.id, cartItems.productId))
    .where(eq(cartItems.cartId, cart.id));

  const totalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
  return { cart, items, totalCents };
}
