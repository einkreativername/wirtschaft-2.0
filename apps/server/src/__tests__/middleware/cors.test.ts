import { afterEach, describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { corsOptions, getCorsOrigins, isOriginAllowed, resolveCorsOrigin } from '../../middleware/cors.js';

const ORIGINAL_NODE_ENV = process.env.NODE_ENV;
const ORIGINAL_CORS = process.env.CORS_ALLOWED_ORIGINS;
const ORIGINAL_ORB = process.env.CORS_ALLOW_ORB_LOCAL;

afterEach(() => {
  if (ORIGINAL_NODE_ENV === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = ORIGINAL_NODE_ENV;
  if (ORIGINAL_CORS === undefined) delete process.env.CORS_ALLOWED_ORIGINS;
  else process.env.CORS_ALLOWED_ORIGINS = ORIGINAL_CORS;
  if (ORIGINAL_ORB === undefined) delete process.env.CORS_ALLOW_ORB_LOCAL;
  else process.env.CORS_ALLOW_ORB_LOCAL = ORIGINAL_ORB;
});

describe('CORS-Whitelist (config)', () => {
  it('exports a CorsOptions with origin array', () => {
    expect(corsOptions).toBeDefined();
    expect(corsOptions.credentials).toBe(true);
    expect(corsOptions.methods).toContain('GET');
    expect(corsOptions.methods).toContain('POST');
    expect(corsOptions.methods).toContain('PATCH');
  });

  it('parses CORS_ALLOWED_ORIGINS env into array', () => {
    process.env['CORS_ALLOWED_ORIGINS'] = 'https://app.example.com,https://www.example.com';
    const origins = getCorsOrigins();
    expect(origins).toEqual(['https://app.example.com', 'https://www.example.com']);
  });

  it('returns dev defaults when no env set', () => {
    delete process.env['CORS_ALLOWED_ORIGINS'];
    process.env['NODE_ENV'] = 'development';
    const origins = getCorsOrigins();
    expect(origins).toContain('http://localhost:5173');
  });

  it('respects CORS_ALLOWED_ORIGINS env when set', () => {
    // CORS_ALLOWED_ORIGINS takes precedence over NODE_ENV-based defaults
    process.env['CORS_ALLOWED_ORIGINS'] = 'https://app.example.com';
    const origins = getCorsOrigins();
    expect(origins).toEqual(['https://app.example.com']);
  });

  it('returns no origins in production when CORS_ALLOWED_ORIGINS is unset', () => {
    delete process.env.CORS_ALLOWED_ORIGINS;
    process.env.NODE_ENV = 'production';
    expect(getCorsOrigins()).toEqual([]);
    expect(resolveCorsOrigin()).toBe(false);
  });

  it('uses the trimmed CORS_ALLOWED_ORIGINS list in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.CORS_ALLOWED_ORIGINS = 'https://wirtschaft-2-0.vercel.app, https://www.example.com';
    expect(resolveCorsOrigin()).toEqual([
      'https://wirtschaft-2-0.vercel.app',
      'https://www.example.com',
    ]);
  });

  it('blocks OrbStack origins in production when CORS_ALLOW_ORB_LOCAL is unset', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.CORS_ALLOWED_ORIGINS;
    delete process.env.CORS_ALLOW_ORB_LOCAL;
    expect(isOriginAllowed('https://webapp.wirtschaft2.orb.local')).toBe(false);
    expect(isOriginAllowed('http://server.wirtschaft2.orb.local')).toBe(false);
    expect(isOriginAllowed('https://evil.example.com')).toBe(false);
    expect(isOriginAllowed('https://webapp.wirtschaft2.orb.local.evil.com')).toBe(false);
  });

  it('allows OrbStack origins in production when CORS_ALLOW_ORB_LOCAL is true or 1', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.CORS_ALLOWED_ORIGINS;
    process.env.CORS_ALLOW_ORB_LOCAL = 'true';
    expect(isOriginAllowed('https://webapp.wirtschaft2.orb.local')).toBe(true);
    process.env.CORS_ALLOW_ORB_LOCAL = '1';
    expect(isOriginAllowed('http://server.wirtschaft2.orb.local')).toBe(true);
    expect(isOriginAllowed('https://evil.example.com')).toBe(false);
    expect(isOriginAllowed('https://webapp.wirtschaft2.orb.local.evil.com')).toBe(false);
  });

  it('allows OrbStack origins outside production by default', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.CORS_ALLOWED_ORIGINS;
    delete process.env.CORS_ALLOW_ORB_LOCAL;
    expect(isOriginAllowed('https://webapp.wirtschaft2.orb.local')).toBe(true);
    expect(isOriginAllowed('http://server.wirtschaft2.orb.local')).toBe(true);
  });

  it('lets false or 0 override the non-production default', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.CORS_ALLOWED_ORIGINS;
    process.env.CORS_ALLOW_ORB_LOCAL = 'false';
    expect(isOriginAllowed('https://webapp.wirtschaft2.orb.local')).toBe(false);
    process.env.CORS_ALLOW_ORB_LOCAL = '0';
    expect(isOriginAllowed('https://webapp.wirtschaft2.orb.local')).toBe(false);
  });

  it('does not treat an explicit whitelist as an OrbStack wildcard', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.CORS_ALLOW_ORB_LOCAL;
    process.env.CORS_ALLOWED_ORIGINS = 'https://wirtschaft-2-0.vercel.app';
    expect(isOriginAllowed('https://wirtschaft-2-0.vercel.app')).toBe(true);
    expect(isOriginAllowed('https://webapp.wirtschaft2.orb.local')).toBe(false);
    expect(isOriginAllowed('https://other.example.com')).toBe(false);
  });
});

describe('CORS preflight', () => {
  it('does not reflect an OrbStack origin in production without CORS_ALLOW_ORB_LOCAL', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.CORS_ALLOWED_ORIGINS;
    delete process.env.CORS_ALLOW_ORB_LOCAL;
    const app = createApp();
    const res = await request(app)
      .options('/auth/register')
      .set('Origin', 'https://webapp.wirtschaft2.orb.local')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('reflects the OrbStack webapp origin on OPTIONS when the flag is set', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.CORS_ALLOWED_ORIGINS;
    process.env.CORS_ALLOW_ORB_LOCAL = 'true';
    const app = createApp();
    const origin = 'https://webapp.wirtschaft2.orb.local';
    const res = await request(app)
      .options('/auth/register')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');

    expect(res.headers['access-control-allow-origin']).toBe(origin);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('does not reflect a public origin in production without a whitelist', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.CORS_ALLOWED_ORIGINS;
    const app = createApp();
    const res = await request(app)
      .options('/auth/register')
      .set('Origin', 'https://evil.example.com')
      .set('Access-Control-Request-Method', 'POST');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
