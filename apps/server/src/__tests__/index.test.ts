import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../index.js';

describe('wirtschaft-server smoke-test', () => {
  it('GET /health returns ok', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'wirtschaft-server' });
  });
});
