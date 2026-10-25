import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useEffect } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../auth-context.js';
import { AuthGuard } from '../AuthGuard.js';
import { resetAuthRefreshState } from '../authRefresh.js';

function RefreshBurst() {
  const { api } = useAuth();
  useEffect(() => {
    void api.request('/cart').catch(() => undefined);
    void api.request('/favorites').catch(() => undefined);
    void api.request('/orders').catch(() => undefined);
  }, [api]);
  return null;
}

describe('AuthProvider refresh dedupe', () => {
  beforeEach(() => {
    localStorage.clear();
    resetAuthRefreshState();
  });

  afterEach(() => {
    resetAuthRefreshState();
    vi.restoreAllMocks();
  });

  it('calls POST /auth/refresh once per page load without a session', async () => {
    const refreshUrls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/auth/refresh')) refreshUrls.push(url);
        return {
          ok: false,
          status: 401,
          json: async () => ({ message: 'no session', code: 'UNAUTHORIZED' }),
        };
      }),
    );

    render(
      <AuthProvider>
        <RefreshBurst />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(refreshUrls.length).toBeGreaterThan(0);
    });
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(refreshUrls).toHaveLength(1);
  });

  it('loads the user from the refresh cookie when localStorage has no token', async () => {
    const calls: { url: string; authorization: string | null }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const authorization = new Headers(init?.headers).get('authorization');
        calls.push({ url, authorization });
        if (url.includes('/auth/refresh')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ accessToken: 'fresh-token' }),
          };
        }
        if (url.includes('/auth/me')) {
          if (authorization !== 'Bearer fresh-token') {
            return {
              ok: false,
              status: 401,
              json: async () => ({ message: 'Unauthorized', code: 'UNAUTHORIZED' }),
            };
          }
          return {
            ok: true,
            status: 200,
            json: async () => ({
              user: {
                id: 7,
                email: 'cookie@wirtschaft.local',
                firstName: 'Cookie',
                lastName: 'Only',
                role: 'CONSUMER',
                roles: ['CONSUMER'],
                onboarded: true,
              },
            }),
          };
        }
        return { ok: false, status: 404, json: async () => ({}) };
      }),
    );

    function SessionProbe() {
      const { user, isLoading } = useAuth();
      if (isLoading) return <p>Lädt...</p>;
      return <p>{user?.email ?? 'none'}</p>;
    }

    render(
      <MemoryRouter initialEntries={['/discover']}>
        <AuthProvider>
          <Routes>
            <Route path="/signin" element={<p>signin</p>} />
            <Route
              path="/discover"
              element={
                <AuthGuard>
                  <SessionProbe />
                </AuthGuard>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('cookie@wirtschaft.local')).toBeInTheDocument();
    });
    expect(screen.queryByText('signin')).toBeNull();
    expect(localStorage.getItem('wirtschaft-access-token')).toBe('fresh-token');
    expect(calls.filter((call) => call.url.includes('/auth/refresh'))).toHaveLength(1);
    expect(calls.find((call) => call.url.includes('/auth/me'))?.authorization).toBe('Bearer fresh-token');
  });
});
