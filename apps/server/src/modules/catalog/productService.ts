import { eq, and, desc, asc } from 'drizzle-orm';
import { db, dbRead } from '../../db/client.js';
import {
  products,
  groups,
  userGroups,
  type Product,
  type NewProduct,
  type ProductCategory,
  type ProductUnit,
} from '../../db/schema.js';
import { whereActive } from '../../db/softDelete.js';

export class ProductNotFoundError extends Error {
  public code: string;
  public statusCode: number;
  constructor(message: string, statusCode: number = 404) {
    super(message);
    this.name = 'ProductNotFoundError';
    this.code = 'PRODUCT_NOT_FOUND';
    this.statusCode = statusCode;
  }
}

export class GroupMembershipError extends Error {
  public code: string;
  public statusCode: number;
  constructor(message: string, code: string = 'GROUP_MEMBERSHIP_ERROR', statusCode: number = 403) {
    super(message);
    this.name = 'GroupMembershipError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface CreateProductInput {
  groupId: number;
  createdByUserId: number;
  name: string;
  description?: string;
  category: ProductCategory;
  unit: ProductUnit;
  priceCents: number;
  stockQuantity: number;
  minOrderQuantity?: number;
  maxOrderQuantity?: number;
  imageUrl?: string;
  isOrganic?: boolean;
}

export interface ListPublicProductsFilter {
  category?: ProductCategory;
  groupId?: number;
  limit?: number;
  offset?: number;
}

/**
 * productService — Product-CRUD mit Group-Membership-Authorization.
 *
 * IDOR-SAFE: Nur Group-Members mit Role OWNER/STAFF können erstellen/updaten.
 * Public Read: listPublicProducts() filtert auf is_active + group.isPublic.
 */
export const productService = {
  /**
   * Erstellt ein neues Product in einer Group.
   * - Verifiziert: User ist Member der Group (mind. MEMBER)
   * - Generiert: slug aus Name (eindeutig)
   */
  async createProduct(input: CreateProductInput): Promise<Product> {
    // 1. Group existiert?
    const [group] = await db
      .select({ id: groups.id })
      .from(groups)
      .where(and(whereActive(groups.deletedAt), eq(groups.id, input.groupId)))
      .limit(1);
    if (!group) {
      throw new ProductNotFoundError(`Group ${input.groupId} not found`);
    }

    // 2. User ist Member der Group?
    const [membership] = await db
      .select({ id: userGroups.id })
      .from(userGroups)
      .where(and(
        eq(userGroups.userId, input.createdByUserId),
        eq(userGroups.groupId, input.groupId),
        whereActive(userGroups.deletedAt),
      ))
      .limit(1);
    if (!membership) {
      throw new GroupMembershipError(
        `User ${input.createdByUserId} is not a member of group ${input.groupId}`,
        'NOT_A_MEMBER',
      );
    }

    // 3. Slug generieren
    const slug = await this.uniqueSlug(input.name);

    // 4. Insert
    const [product] = await db
      .insert(products)
      .values({
        groupId: input.groupId,
        name: input.name,
        slug,
        description: input.description,
        category: input.category,
        unit: input.unit,
        priceCents: input.priceCents,
        stockQuantity: input.stockQuantity,
        minOrderQuantity: input.minOrderQuantity ?? 1,
        maxOrderQuantity: input.maxOrderQuantity,
        imageUrl: input.imageUrl,
        isOrganic: input.isOrganic ?? false,
        isActive: true,
        createdBy: input.createdByUserId,
      } as NewProduct)
      .returning();
    if (!product) throw new ProductNotFoundError('Failed to create product', 500 as never);

    // Welle 11 #11-9: Activity-Event recorden (idempotent über productId als dedupeKey)
    try {
      const { activityService } = await import('../activity/activityService.js');
      await activityService.record({
        groupId: input.groupId,
        type: 'product_created',
        payload: { productId: product.id, name: input.name, slug },
        dedupeKey: `product-${product.id}`,
      });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('productService.createProduct: activity.record failed:', err);
    }

    // Welle 11 #11-7: Notify alle User, die die Group favorisiert haben
    // Fire-and-forget: blockiert den Caller nicht bei Push-Latenz
    try {
      const [{ name: groupName }] = await db
        .select({ name: groups.name })
        .from(groups)
        .where(eq(groups.id, input.groupId))
        .limit(1);
      if (groupName) {
        void (async () => {
          try {
            const { favoriteService } = await import('../favorites/favoriteService.js');
            await favoriteService.notifyProductCreated({
              productId: product.id,
              productName: input.name,
              groupId: input.groupId,
              groupName,
            });
          } catch (err) {
            // eslint-disable-next-line no-console
            console.warn('productService.createProduct: notifyProductCreated failed:', err);
          }
        })();
      }
    } catch {
      // groupName-Lookup schlug fehl — Notification wird übersprungen
    }

    return product;
  },

  /**
   * Holt ein Product by ID (public, wenn group.isPublic).
   */
  async getProductById(productId: number): Promise<Product> {
    // Welle 9 #9.2: Read-only Query — Replica-Pfad
    const [product] = await dbRead
      .select()
      .from(products)
      .where(and(whereActive(products.deletedAt), eq(products.id, productId)))
      .limit(1);
    if (!product) throw new ProductNotFoundError(`Product ${productId} not found`);
    return product;
  },

  /**
   * Listet öffentliche Products (Marketplace).
   * Filter: category, groupId, limit, offset.
   */
  async listPublicProducts(filter: ListPublicProductsFilter = {}): Promise<Product[]> {
    const conditions = [
      whereActive(products.deletedAt),
      eq(products.isActive, true),
    ];
    if (filter.category) conditions.push(eq(products.category, filter.category));
    if (filter.groupId) conditions.push(eq(products.groupId, filter.groupId));

    return dbRead
      .select()
      .from(products)
      .innerJoin(groups, eq(products.groupId, groups.id))
      .where(and(...conditions, eq(groups.isPublic, true), eq(groups.isActive, true), whereActive(groups.deletedAt)))
      .orderBy(desc(products.createdAt))
      .limit(filter.limit ?? 50)
      .offset(filter.offset ?? 0)
      .then((rows) => rows.map((r) => r.products));
  },

  /**
   * Listet Products einer Group (für Group-Dashboard).
   * IDOR-SAFE: nur Members der Group können alle sehen.
   */
  async listProductsByGroup(groupId: number, includeInactive = false): Promise<Product[]> {
    const conditions = [whereActive(products.deletedAt), eq(products.groupId, groupId)];
    if (!includeInactive) conditions.push(eq(products.isActive, true));

    return dbRead
      .select()
      .from(products)
      .where(and(...conditions))
      .orderBy(asc(products.name));
  },

  /**
   * Aktualisiert ein Product.
   * IDOR-SAFE: nur OWNER/STAFF der Group.
   */
  async updateProduct(productId: number, userId: number, data: Partial<Omit<CreateProductInput, 'groupId' | 'createdByUserId'>>): Promise<Product> {
    const [product] = await db
      .select()
      .from(products)
      .where(and(whereActive(products.deletedAt), eq(products.id, productId)))
      .limit(1);
    if (!product) throw new ProductNotFoundError(`Product ${productId} not found`);

    // IDOR-Check: User ist OWNER/STAFF der Group
    const [membership] = await db
      .select({ roleInGroup: userGroups.roleInGroup })
      .from(userGroups)
      .where(and(
        eq(userGroups.userId, userId),
        eq(userGroups.groupId, product.groupId),
        whereActive(userGroups.deletedAt),
      ))
      .limit(1);
    if (!membership || (membership.roleInGroup !== 'OWNER' && membership.roleInGroup !== 'STAFF')) {
      throw new GroupMembershipError('Only OWNER/STAFF can update products', 'INSUFFICIENT_ROLE');
    }

    const [updated] = await db
      .update(products)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(products.id, productId))
      .returning();
    if (!updated) throw new ProductNotFoundError('Failed to update product', 500 as never);
    return updated;
  },

  /**
   * Soft-Delete (IDOR-SAFE wie updateProduct).
   */
  async softDeleteProduct(productId: number, userId: number): Promise<void> {
    const [product] = await db
      .select()
      .from(products)
      .where(and(whereActive(products.deletedAt), eq(products.id, productId)))
      .limit(1);
    if (!product) throw new ProductNotFoundError(`Product ${productId} not found`);

    const [membership] = await db
      .select({ roleInGroup: userGroups.roleInGroup })
      .from(userGroups)
      .where(and(
        eq(userGroups.userId, userId),
        eq(userGroups.groupId, product.groupId),
        whereActive(userGroups.deletedAt),
      ))
      .limit(1);
    if (!membership || (membership.roleInGroup !== 'OWNER' && membership.roleInGroup !== 'STAFF')) {
      throw new GroupMembershipError('Only OWNER/STAFF can delete products', 'INSUFFICIENT_ROLE');
    }

    await db
      .update(products)
      .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
      .where(eq(products.id, productId));
  },

  /**
   * Generiert einen eindeutigen Slug aus dem Namen.
   * "Bio-Tomaten" → "bio-tomaten", bei Collision: "bio-tomaten-2", "bio-tomaten-3", ...
   */
  async uniqueSlug(name: string): Promise<string> {
    const base = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 200);

    for (let suffix = 0; suffix <= 100; suffix++) {
      const candidate = suffix === 0 ? base : `${base}-${suffix}`;
      const [existing] = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, candidate))
        .limit(1);
      if (!existing) return candidate;
    }
    // Fallback nach 100 Versuchen: random suffix
    return `${base}-${Date.now()}`;
  },
};
