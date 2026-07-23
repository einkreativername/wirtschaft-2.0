import { describe, it, expect } from 'vitest';
import { corsOptions, getCorsOrigins } from '../../middleware/cors.js';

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
});
