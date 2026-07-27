/**
 * discoverService — Map-Discovery Aggregation (Groups + Products in Bounding-Box)
 *
 * Strategie:
 * 1. Bounding-Box Query (mit Index-Support, schnell für große Datenmengen)
 * 2. Post-Filter mit Haversine (exakte Distanz, schließt Bounding-Box-Eckfälle aus)
 * 3. distanceKm wird für jedes Result berechnet
 *
 * IDOR-SAFE:
 * - Nur public + active Groups
 * - Nur active Products aus public Groups
 * - Kein Auth-Context nötig (public marketplace)
 */

import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { groups, products, type Group, type Product } from '../../db/schema.js';
import { whereActive } from '../../db/softDelete.js';
import { geoService } from './geoService.js';
import { createCache } from '../../lib/cache.js';

export interface DiscoverInput {
  lat: number;
  lng: number;
  radiusKm: number;
  types?: Array<'groups' | 'products'>; // default: beides
  category?: string; // product category filter
  subcategory?: string; // group subcategory filter
  limit?: number;
}

export interface DiscoverResultGroup extends Group {
  distanceKm: number;
}

export interface DiscoverResultProduct extends Product {
  distanceKm: number;
}

export interface DiscoverResult {
  groups: DiscoverResultGroup[];
  products: DiscoverResultProduct[];
  center: { lat: number; lng: number };
  radiusKm: number;
}

export const discoverService = {
  /**
   * Map-Discovery: findet alle öffentlichen Groups + Products in radiusKm um (lat, lng).
   * - types default: ['groups', 'products']
   * - Sortiert nach distanceKm ASC
   * - Cached 60s in Redis (Welle 9-01)
   */
  async discover(input: DiscoverInput): Promise<DiscoverResult> {
    const types = input.types ?? ['groups', 'products'];
    const subcategory = input.subcategory ?? '';
    const category = input.category ?? '';
    const limit = input.limit ?? 100;
    // Cache-Key: position-basiert (auf 2 Dezimalen gerundet für Cache-Hit-Rate)
    const cacheKey = `discover:${input.lat.toFixed(2)}:${input.lng.toFixed(2)}:${input.radiusKm}:${types.join(',')}:${subcategory}:${category}:${limit}`;
    const cache = createCache<DiscoverResult>({ key: cacheKey, ttl: 60 });
    const cached = await cache.get();
    if (cached) return cached;

    const result = await this.computeDiscover(input);
    await cache.set(result);
    return result;
  },

  /** Internal: eigentliche Discover-Logik (ohne Cache) */
  async computeDiscover(input: DiscoverInput): Promise<DiscoverResult> {
    const types = input.types ?? ['groups', 'products'];
    const includeGroups = types.includes('groups');
    const includeProducts = types.includes('products');
    const box = geoService.boundingBox(input.lat, input.lng, input.radiusKm);
    const limit = input.limit ?? 100;

    const result: DiscoverResult = {
      groups: [],
      products: [],
      center: { lat: input.lat, lng: input.lng },
      radiusKm: input.radiusKm,
    };

    // ─── Groups ─────────────────────────────────────────────
    if (includeGroups) {
      const groupConditions = [
        whereActive(groups.deletedAt),
        eq(groups.isPublic, true),
        eq(groups.isActive, true),
        sql`${groups.latitude} IS NOT NULL`,
        sql`${groups.longitude} IS NOT NULL`,
        gte(groups.latitude, box.minLat),
        lte(groups.latitude, box.maxLat),
        gte(groups.longitude, box.minLng),
        lte(groups.longitude, box.maxLng),
      ];
      if (input.subcategory) {
        // Cast zu BusinessSubcategory — runtime-validiert in der Route via Zod
        groupConditions.push(eq(groups.subcategory, input.subcategory as never));
      }

      const candidateGroups = await db
        .select()
        .from(groups)
        .where(and(...groupConditions))
        .limit(limit * 3); // overshoot für Haversine-Filter

      result.groups = candidateGroups
        .map((g) => ({
          ...g,
          distanceKm: geoService.haversineDistance(input.lat, input.lng, g.latitude!, g.longitude!),
        }))
        .filter((g) => g.distanceKm <= input.radiusKm)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, limit);
    }

    // ─── Products ───────────────────────────────────────────
    if (includeProducts) {
      const productConditions = [
        whereActive(products.deletedAt),
        eq(products.isActive, true),
        // Nur Products aus public groups (JOIN via groups table)
        eq(groups.isPublic, true),
        eq(groups.isActive, true),
        whereActive(groups.deletedAt),
        sql`${groups.latitude} IS NOT NULL`,
        sql`${groups.longitude} IS NOT NULL`,
        gte(groups.latitude, box.minLat),
        lte(groups.latitude, box.maxLat),
        gte(groups.longitude, box.minLng),
        lte(groups.longitude, box.maxLng),
      ];
      if (input.category) {
        productConditions.push(eq(products.category, input.category as Product['category']));
      }

      const candidateProducts = await db
        .select({
          product: products,
          groupLat: groups.latitude,
          groupLng: groups.longitude,
        })
        .from(products)
        .innerJoin(groups, eq(products.groupId, groups.id))
        .where(and(...productConditions))
        .limit(limit * 3);

      result.products = candidateProducts
        .map((row) => ({
          ...row.product,
          distanceKm: geoService.haversineDistance(
            input.lat, input.lng,
            row.groupLat!, row.groupLng!,
          ),
        }))
        .filter((p) => p.distanceKm <= input.radiusKm)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, limit);
    }

    return result;
  },
};
