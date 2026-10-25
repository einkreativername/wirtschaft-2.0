/**
 * favoriteService (Welle 7 Plan 03)
 *
 * Favoriten/Wunschliste — User können Groups + Products speichern.
 * - Toggle: wenn vorhanden → entfernen, sonst hinzufügen
 * - Liste paginiert, gefiltert nach targetType
 */
/* eslint-disable @typescript-eslint/no-explicit-any -- raw SQL results (db.execute(sql)) return untyped rows from Drizzle; the shape is documented per-query above */
import { db } from '../../db/client.js';
import { favorites, groups, products } from '../../db/schema.js';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { BadRequestError } from '../../lib/error.js';

export const toggleFavoriteSchema = z.object({
  targetType: z.enum(['group', 'product']),
  targetId: z.number().int().positive(),
});

export type ToggleFavoriteInput = z.infer<typeof toggleFavoriteSchema>;

export interface FavoriteListItem {
  id: number;
  targetType: 'group' | 'product';
  targetId: number;
  createdAt: Date;
  // Joined data
  name?: string;
  description?: string | null;
  imageUrl?: string | null;
  priceCents?: number;
  unit?: string;
  groupName?: string;
}

export const favoriteService = {
  /**
   * Toggle: wenn Favorit existiert → entfernen, sonst hinzufügen.
   * Returns: { isFavorited: boolean }
   */
  async toggle(userId: number, input: ToggleFavoriteInput): Promise<{ isFavorited: boolean }> {
    const validated = toggleFavoriteSchema.parse(input);

    // Existiert?
    const [existing] = await db
      .select()
      .from(favorites)
      .where(
        and(
          eq(favorites.userId, userId),
          eq(favorites.targetType, validated.targetType),
          eq(favorites.targetId, validated.targetId),
        ),
      );

    if (existing) {
      await db.delete(favorites).where(eq(favorites.id, existing.id));
      return { isFavorited: false };
    }

    // Target existiert?
    if (validated.targetType === 'group') {
      const [g] = await db.select().from(groups).where(eq(groups.id, validated.targetId));
      if (!g) throw new BadRequestError('Group not found');
    } else {
      const [p] = await db.select().from(products).where(eq(products.id, validated.targetId));
      if (!p) throw new BadRequestError('Product not found');
    }

    await db.insert(favorites).values({
      userId,
      targetType: validated.targetType,
      targetId: validated.targetId,
    });
    return { isFavorited: true };
  },

  /**
   * Liste alle Favoriten (paginiert, optional gefiltert nach type).
   * Joined mit groups/products für Kontext.
   */
  async list(userId: number, options: { page?: number; limit?: number; targetType?: 'group' | 'product' } = {}) {
    const page = options.page ?? 1;
    const limit = Math.min(50, options.limit ?? 20);
    const offset = (page - 1) * limit;

    // Group-Favoriten
    let groupItems: any[] = [];
    if (!options.targetType || options.targetType === 'group') {
      const result: any = await db.execute(sql`
        SELECT f.id, f.target_type, f.target_id, f.created_at,
               g.name, g.description, g.subcategory, g.is_verified
        FROM wirtschaft2.favorites f
        JOIN wirtschaft2.groups g ON g.id = f.target_id
        WHERE f.user_id = ${userId} AND f.target_type = 'group'
        ORDER BY f.created_at DESC
        LIMIT ${options.targetType ? limit : Math.ceil(limit / 2)} OFFSET ${offset}
      `);
      groupItems = Array.isArray(result) ? result : (result.rows ?? []);
    }

    // Product-Favoriten
    let productItems: any[] = [];
    if (!options.targetType || options.targetType === 'product') {
      const result: any = await db.execute(sql`
        SELECT f.id, f.target_type, f.target_id, f.created_at,
               p.name, p.description, p.price_cents, p.unit,
               p.image_url, p.group_id, g.name AS "groupName"
        FROM wirtschaft2.favorites f
        JOIN wirtschaft2.products p ON p.id = f.target_id
        JOIN wirtschaft2.groups g ON g.id = p.group_id
        WHERE f.user_id = ${userId} AND f.target_type = 'product'
        ORDER BY f.created_at DESC
        LIMIT ${options.targetType ? limit : Math.ceil(limit / 2)} OFFSET ${offset}
      `);
      productItems = Array.isArray(result) ? result : (result.rows ?? []);
    }

    // Total counts
    const totalResult: any = await db.execute(sql`
      SELECT
        COUNT(*) FILTER (WHERE target_type = 'group')::INTEGER AS groups,
        COUNT(*) FILTER (WHERE target_type = 'product')::INTEGER AS products
      FROM wirtschaft2.favorites WHERE user_id = ${userId}
    `);
    const totalArr = Array.isArray(totalResult) ? totalResult : (totalResult.rows ?? []);
    const counts = totalArr[0] ?? { groups: 0, products: 0 };

    return {
      groups: groupItems,
      products: productItems,
      totalGroups: Number(counts.groups),
      totalProducts: Number(counts.products),
      page,
      limit,
    };
  },

  /**
   * Status für ein einzelnes Target prüfen.
   */
  async isFavorited(userId: number, targetType: 'group' | 'product', targetId: number): Promise<boolean> {
    const [existing] = await db
      .select()
      .from(favorites)
      .where(
        and(
          eq(favorites.userId, userId),
          eq(favorites.targetType, targetType),
          eq(favorites.targetId, targetId),
        ),
      );
    return !!existing;
  },

  /**
   * Set von favorisierten IDs (für Batch-Status in Listen).
   */
  async getFavoritedIds(userId: number, targetType: 'group' | 'product', targetIds: number[]): Promise<Set<number>> {
    if (targetIds.length === 0) return new Set();
    // Use sql.join to create IN (?, ?, ?) with proper parameterization
    const result: any = await db.execute(sql`
      SELECT target_id FROM wirtschaft2.favorites
      WHERE user_id = ${userId} AND target_type = ${targetType}
        AND target_id IN (${sql.join(targetIds.map((id) => sql`${id}`), sql`, `)})
    `);
    const rows = Array.isArray(result) ? result : (result.rows ?? []);
    return new Set(rows.map((r: any) => Number(r.target_id)));
  },

  /**
   * Einzelner Favorit entfernen.
   */
  async remove(userId: number, targetType: 'group' | 'product', targetId: number) {
    await db
      .delete(favorites)
      .where(
        and(
          eq(favorites.userId, userId),
          eq(favorites.targetType, targetType),
          eq(favorites.targetId, targetId),
        ),
      );
  },

  /**
   * Welle 11 #11-7: Notify alle User, die diese Group favorisiert haben,
   * dass ein neues Produkt gepostet wurde.
   *
   * - Rate-Limit: max 1 pro Group pro User pro 24h
   * - User-Setting `notify_on_favorite_group_new_product = false` → skip
   * - Fire-and-forget: Errors werden geloggt, blockieren den Aufrufer nicht
   */
  async notifyProductCreated(args: {
    productId: number;
    productName: string;
    groupId: number;
    groupName: string;
  }): Promise<{ notified: number; skipped: number }> {
    const { productId, productName, groupId, groupName } = args;
    let notified = 0;
    let skipped = 0;

    // Fans (User mit favorite für diese Group)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw SQL row
    const fansResult: any = await db.execute(sql`
      SELECT f.user_id, u.notify_on_favorite_group_new_product
      FROM wirtschaft2.favorites f
      JOIN wirtschaft2.users u ON u.id = f.user_id
      WHERE f.target_type = 'group' AND f.target_id = ${groupId}
        AND u.is_active = true
        AND u.deleted_at IS NULL
    `);
    const fans = Array.isArray(fansResult) ? fansResult : (fansResult.rows ?? []);

    if (fans.length === 0) return { notified, skipped };

    const { notificationService } = await import('../notifications/notificationService.js');
    const linkKey = `group=${groupId}`;

    for (const fan of fans) {
      const userId = Number(fan.user_id);
      const wantsNotif = fan.notify_on_favorite_group_new_product !== false;
      if (!wantsNotif) {
        skipped += 1;
        continue;
      }

      // Rate-Limit: bereits in den letzten 24h benachrichtigt?
      const already = await notificationService.hasRecentNotification(
        userId,
        'favorite_group_new_product',
        linkKey,
        24,
      );
      if (already) {
        skipped += 1;
        continue;
      }

      try {
        await notificationService.createAndPush(userId, {
          userId,
          type: 'favorite_group_new_product',
          title: `Neues Produkt: ${productName}`,
          body: `${groupName} hat ein neues Produkt veröffentlicht`,
          link: `/products/${productId}?group=${groupId}`,
        });
        notified += 1;
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn(`favoriteService.notifyProductCreated failed for user ${userId}:`, err);
        skipped += 1;
      }
    }
    return { notified, skipped };
  },
};
