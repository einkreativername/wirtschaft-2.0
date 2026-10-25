import { describe, expect, it } from 'vitest';
import { joinApiUrl, resolveSocketIoEndpoint } from '../api.js';

describe('relative VITE_API_BASE=/api', () => {
  it('keeps fetch targets relative so a prefix-stripping proxy can forward them', () => {
    expect(joinApiUrl('/api', '/auth/me')).toBe('/api/auth/me');
    expect(joinApiUrl('/api/', '/auth/refresh')).toBe('/api/auth/refresh');
    expect(joinApiUrl('http://localhost:3001', '/auth/me')).toBe('http://localhost:3001/auth/me');
    expect(joinApiUrl('/api', '/api/newsletter/subscribe')).toBe('/api/api/newsletter/subscribe');
    expect(joinApiUrl('/api', '/admin/media/4/file')).toBe('/api/admin/media/4/file');
    expect(joinApiUrl('/api', '/admin/audit-log/export.csv')).toBe('/api/admin/audit-log/export.csv');
  });

  it('does not treat a relative API base as a socket.io namespace', () => {
    expect(resolveSocketIoEndpoint('/api', 'https://webapp.wirtschaft2.orb.local')).toEqual({
      url: 'https://webapp.wirtschaft2.orb.local',
      path: '/api/socket.io',
    });
    expect(resolveSocketIoEndpoint('http://localhost:3001', 'https://app.example')).toEqual({
      url: 'http://localhost:3001',
      path: '/socket.io',
    });
  });
});
