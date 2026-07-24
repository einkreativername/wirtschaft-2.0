/**
 * Media library service (Welle 6 Plan 03)
 * Files stored under UPLOAD_DIR (default ./uploads), metadata in media_assets.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { and, desc, eq, isNull, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { mediaAssets } from '../../db/schema.js';
import { NotFoundError, BadRequestError } from '../../lib/error.js';
import { validateAndProcessUpload } from '../../lib/upload.js';

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? path.resolve(process.cwd(), 'uploads');

async function ensureUploadDir(bucket: string): Promise<string> {
  const dir = path.join(UPLOAD_DIR, bucket);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export async function listMedia(opts: {
  bucket?: string;
  limit?: number;
  offset?: number;
} = {}) {
  const limit = Math.min(Math.max(opts.limit ?? 40, 1), 100);
  const offset = Math.max(opts.offset ?? 0, 0);
  const conditions: SQL[] = [isNull(mediaAssets.deletedAt)];
  if (opts.bucket) conditions.push(eq(mediaAssets.bucket, opts.bucket));
  const where = and(...conditions);

  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        id: mediaAssets.id,
        filename: mediaAssets.filename,
        originalName: mediaAssets.originalName,
        mime: mediaAssets.mime,
        sizeBytes: mediaAssets.sizeBytes,
        bucket: mediaAssets.bucket,
        ownerId: mediaAssets.ownerId,
        createdAt: mediaAssets.createdAt,
      })
      .from(mediaAssets)
      .where(where)
      .orderBy(desc(mediaAssets.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`COUNT(*)::int` }).from(mediaAssets).where(where),
  ]);

  return {
    media: rows.map((r) => ({
      ...r,
      url: `/admin/media/${r.id}/file`,
    })),
    total: Number(countRow?.count ?? 0),
    limit,
    offset,
  };
}

export async function getMediaById(id: number) {
  const [row] = await db
    .select()
    .from(mediaAssets)
    .where(and(eq(mediaAssets.id, id), isNull(mediaAssets.deletedAt)))
    .limit(1);
  if (!row) throw new NotFoundError(`Media ${id} not found`);
  return row;
}

export async function createMediaFromBase64(input: {
  filename: string;
  dataBase64: string;
  bucket?: string;
  ownerId?: number;
}) {
  const bucket = (input.bucket?.trim() || 'default').slice(0, 64);
  if (!/^[a-zA-Z0-9_-]+$/.test(bucket)) {
    throw new BadRequestError('Invalid bucket name');
  }

  let buffer: Buffer;
  try {
    // strip data-url prefix if present
    const raw = input.dataBase64.replace(/^data:[^;]+;base64,/, '');
    buffer = Buffer.from(raw, 'base64');
  } catch {
    throw new BadRequestError('Invalid base64 data');
  }

  const processed = await validateAndProcessUpload(buffer, input.filename);
  const dir = await ensureUploadDir(bucket);
  const storagePath = path.join(dir, processed.filename);
  await fs.writeFile(storagePath, processed.buffer);

  const [row] = await db
    .insert(mediaAssets)
    .values({
      filename: processed.filename,
      originalName: input.filename,
      mime: processed.mime,
      sizeBytes: processed.buffer.length,
      storagePath,
      bucket,
      ownerId: input.ownerId ?? null,
    })
    .returning();

  return {
    ...row!,
    url: `/admin/media/${row!.id}/file`,
  };
}

export async function softDeleteMedia(id: number) {
  const [row] = await db
    .update(mediaAssets)
    .set({ deletedAt: new Date() })
    .where(and(eq(mediaAssets.id, id), isNull(mediaAssets.deletedAt)))
    .returning({ id: mediaAssets.id });
  if (!row) throw new NotFoundError(`Media ${id} not found`);
}

export async function readMediaFile(id: number): Promise<{ buffer: Buffer; mime: string; filename: string }> {
  const row = await getMediaById(id);
  const buffer = await fs.readFile(row.storagePath);
  return { buffer, mime: row.mime, filename: row.filename };
}
