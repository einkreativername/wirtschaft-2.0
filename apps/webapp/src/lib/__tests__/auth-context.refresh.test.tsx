import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useEffect } from 'react';
import { render, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../auth-context.js';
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
});
