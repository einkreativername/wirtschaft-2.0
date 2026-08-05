/**
 * Activity-Service (Welle 11 #11-9)
 *
 * Chronologischer Group-Activity-Feed.
 * - record() — INSERT ... ON CONFLICT DO NOTHING (idempotent über dedupeKey)
 * - listForGroup() — paginiert, neueste zuerst, mit Filter (type, since)
 * - WebSocket-Push an Group-Channel bei neuen Events
 */
import { and, desc, eq, gte, inArray, lt, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { activityEvents, type ActivityType, type ActivityVisibility } from '../../db/schema.js';
import { logger } from '../../lib/logger.js';

export interface RecordActivityInput {
  groupId: number;
  type: ActivityType;
  payload?: Record<string, unknown>;
  dedupeKey?: string;
  visibility?: ActivityVisibility;
}

export interface ActivityListItem {
  id: number;
  groupId: number;
  type: string;
  payload: Record<string, unknown>;
  visibility: string;
  createdAt: string;
}

export interface ListActivityOptions {
  limit?: number;
  beforeId?: number;
  type?: ActivityType;
  since?: Date;
}

export const activityService = {
  /**
   * Record: INSERT mit ON CONFLICT (group_id, type, dedupe_key) DO NOTHING.
   * Idempotent: derselbe dedupeKey für selbe (group, type) wird nicht dupliziert.
   *
   * WebSocket-Push (fire-and-forget) an Group-Channel "group:{groupId}".
   */
  async record(input: RecordActivityInput): Promise<{ created: boolean; id?: number }> {
    if (input.dedupeKey) {
      // Idempotent: ON CONFLICT DO NOTHING
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw SQL
      const result: any = await db.execute(sql`
        INSERT INTO wirtschaft2.activity_events
          (group_id, type, payload, dedupe_key, visibility)
        VALUES (
          ${input.groupId},
          ${input.type},
          ${JSON.stringify(input.payload ?? {})}::jsonb,
          ${input.dedupeKey},
          ${input.visibility ?? 'PUBLIC'}
        )
        ON CONFLICT (group_id, type, dedupe_key)
        WHERE dedupe_key IS NOT NULL
        DO NOTHING
        RETURNING id
      `);
      const rows = Array.isArray(result) ? result : (result.rows ?? []);
      const created = rows.length > 0;
      if (created) {
        void emitToGroup(input.groupId, {
          id: Number(rows[0]?.id ?? 0),
          groupId: input.groupId,
          type: input.type,
          payload: input.payload ?? {},
          visibility: input.visibility ?? 'PUBLIC',
          createdAt: new Date().toISOString(),
        });
      }
      return { created, id: created ? Number(rows[0]?.id) : undefined };
    }
    // Ohne dedupeKey: einfacher Insert
    const [row] = await db
      .insert(activityEvents)
      .values({
        groupId: input.groupId,
        type: input.type,
        payload: input.payload ?? {},
        dedupeKey: null,
        visibility: input.visibility ?? 'PUBLIC',
      })
      .returning({ id: activityEvents.id });
    if (row) {
      void emitToGroup(input.groupId, {
        id: row.id,
        groupId: input.groupId,
        type: input.type,
        payload: input.payload ?? {},
        visibility: input.visibility ?? 'PUBLIC',
        createdAt: new Date().toISOString(),
      });
      return { created: true, id: row.id };
    }
    return { created: false };
  },

  /**
   * List: chronologisch (neueste zuerst), paginiert via beforeId (cursor).
   * Filter: type, since.
   */
  async listForGroup(groupId: number, opts: ListActivityOptions = {}): Promise<ActivityListItem[]> {
    const limit = Math.min(50, opts.limit ?? 20);
    const conditions: SQL[] = [eq(activityEvents.groupId, groupId)];
    if (opts.type) conditions.push(eq(activityEvents.type, opts.type));
    if (opts.since) conditions.push(gte(activityEvents.createdAt, opts.since));
    if (opts.beforeId) conditions.push(lt(activityEvents.id, opts.beforeId));

    const rows = await db
      .select()
      .from(activityEvents)
      .where(and(...conditions))
      .orderBy(desc(activityEvents.createdAt), desc(activityEvents.id))
      .limit(limit);
    return rows.map((r) => ({
      id: r.id,
      groupId: r.groupId,
      type: r.type,
      payload: r.payload,
      visibility: r.visibility,
      createdAt: r.createdAt.toISOString(),
    }));
  },

  /**
   * Bulk-List für mehrere Groups gleichzeitig (für Feed-Page mit mehreren subscribed Groups).
   */
  async listForGroups(
    groupIds: number[],
    opts: { limit?: number; type?: ActivityType } = {},
  ): Promise<ActivityListItem[]> {
    if (groupIds.length === 0) return [];
    const limit = Math.min(100, opts.limit ?? 30);
    const conditions: SQL[] = [inArray(activityEvents.groupId, groupIds)];
    if (opts.type) conditions.push(eq(activityEvents.type, opts.type));
    const rows = await db
      .select()
      .from(activityEvents)
      .where(and(...conditions))
      .orderBy(desc(activityEvents.createdAt), desc(activityEvents.id))
      .limit(limit);
    return rows.map((r) => ({
      id: r.id,
      groupId: r.groupId,
      type: r.type,
      payload: r.payload,
      visibility: r.visibility,
      createdAt: r.createdAt.toISOString(),
    }));
  },
};

/**
 * WebSocket-Emitter (fire-and-forget). Fehler werden geloggt, nicht geworfen.
 */
async function emitToGroup(
  groupId: number,
  event: ActivityListItem,
): Promise<void> {
  try {
    const { wsEmit } = await import('../../lib/websocket.js');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- reason: wsEmit-typing
    (wsEmit as any).groupActivity?.(groupId, event);
  } catch (err) {
    logger.warn({ err, groupId, eventId: event.id }, 'activityService: ws emit failed');
  }
}
