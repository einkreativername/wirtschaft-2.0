import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

describe('wirtschaft-server app', () => {
  it('GET /health returns ok', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'wirtschaft-server' });
  });

  it('GET /health/ready reports service + version + dependency checks', async () => {
    const app = createApp();
    const res = await request(app).get('/health/ready');
    // Live DB + Redis in test env → ready
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ready',
      service: 'wirtschaft-server',
      checks: { postgres: 'up', redis: 'up' },
    });
    expect(res.body.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(res.body.uptime).toBeGreaterThanOrEqual(0);
    expect(res.body.env).toBeDefined();
  });

  it('GET /health sets X-Request-Id header', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });

  it('echoes incoming X-Request-Id header', async () => {
    const app = createApp();
    const customId = 'my-trace-id-123';
    const res = await request(app).get('/health').set('X-Request-Id', customId);
    expect(res.headers['x-request-id']).toBe(customId);
  });

  it('returns 404 JSON for unknown routes', async () => {
    const app = createApp();
    const res = await request(app).get('/unknown-route');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      error: { code: 'NOT_FOUND' },
    });
  });
});
