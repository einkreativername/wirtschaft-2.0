import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';

describe('newsletter paths behind an /api prefix strip', () => {
  const app = createApp();

  it('serves verify and unsubscribe on the stripped path as well as /api', async () => {
    for (const path of [
      '/api/newsletter/verify',
      '/newsletter/verify',
      '/api/newsletter/unsubscribe',
      '/newsletter/unsubscribe',
    ]) {
      const res = await request(app).get(path);
      expect(res.status, path).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION');
    }
  });
});
