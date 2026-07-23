import { isNull, type SQL } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

/**
 * Soft-Delete-Filter: gibt eine SQL-Bedingung zurück, die aktive Rows filtert.
 *
 * @param deletedAtColumn - Die `deletedAt`-Spalte der Tabelle
 * @returns SQL-Bedingung `WHERE deletedAt IS NULL`
 *
 * Usage:
 * ```ts
 * const activeUsers = await db
 *   .select()
 *   .from(users)
 *   .where(whereActive(users.deletedAt));
 *
 * // Mit zusätzlichen Filtern kombinieren:
 * const activeMunichProducers = await db
 *   .select()
 *   .from(producerProfiles)
 *   .where(and(
 *     whereActive(producerProfiles.deletedAt),
 *     eq(producerProfiles.city, 'Munich')
 *   ));
 * ```
 */
export function whereActive(deletedAtColumn: AnyPgColumn): SQL {
  return isNull(deletedAtColumn);
}
