import { describe, it, expect, afterAll } from 'vitest';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const tmpUpload = await fs.mkdtemp(path.join(os.tmpdir(), 'wirtschaft-media-'));
process.env.UPLOAD_DIR = tmpUpload;

const { getAllSettings, updateSettings, getPublicSettings } = await import('../settingsService.js');
const { createMediaFromBase64, listMedia, softDeleteMedia, readMediaFile } =
  await import('../mediaService.js');
const { db } = await import('../../../db/client.js');
const { mediaAssets } = await import('../../../db/schema.js');

// 1x1 PNG
const PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

afterAll(async () => {
  const listed = await listMedia({ limit: 100 });
  for (const m of listed.media) {
    try {
      await softDeleteMedia(m.id);
    } catch {
      /* ignore */
    }
  }
  await fs.rm(tmpUpload, { recursive: true, force: true });
});

describe('settingsService', () => {
  it('returns defaults and allows patch', async () => {
    const before = await getAllSettings();
    expect(typeof before.maintenanceMode).toBe('boolean');
    expect(typeof before.betaSignupActive).toBe('boolean');

    const updated = await updateSettings({
      welcomeMessage: 'Test-Welcome',
      defaultProducerRadiusKm: 75,
    });
    expect(updated.welcomeMessage).toBe('Test-Welcome');
    expect(updated.defaultProducerRadiusKm).toBe(75);

    const pub = await getPublicSettings();
    expect(pub.welcomeMessage).toBe('Test-Welcome');
    expect(pub).not.toHaveProperty('defaultProducerRadiusKm');
  });

  it('rejects invalid radius', async () => {
    await expect(updateSettings({ defaultProducerRadiusKm: 9999 })).rejects.toThrow(/1–500|1-500|must be/i);
  });
});

describe('mediaService', () => {
  it('uploads, lists, serves, soft-deletes', async () => {
    const created = await createMediaFromBase64({
      filename: 'dot.png',
      dataBase64: PNG_B64,
      bucket: 'testbucket',
    });
    expect(created.id).toBeTypeOf('number');
    expect(created.mime).toMatch(/image\//);
    expect(created.bucket).toBe('testbucket');

    const list = await listMedia({ bucket: 'testbucket' });
    expect(list.media.some((m) => m.id === created.id)).toBe(true);

    const file = await readMediaFile(created.id);
    expect(file.buffer.length).toBeGreaterThan(0);

    await softDeleteMedia(created.id);
    const after = await listMedia({ bucket: 'testbucket' });
    expect(after.media.find((m) => m.id === created.id)).toBeUndefined();

    // hard-clean row for next runs
    await db.delete(mediaAssets).where(eq(mediaAssets.id, created.id));
  });
});
