import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ApiClient, ApiError } from '../api.js';

const storage: Record<string, string> = {};
const localStorageMock = {
  getItem: (k: string) => storage[k] ?? null,
  setItem: (k: string, v: string) => {
    storage[k] = v;
  },
  removeItem: (k: string) => {
    delete storage[k];
  },
  clear: () => {
    Object.keys(storage).forEach((k) => delete storage[k]);
  },
  key: (i: number) => Object.keys(storage)[i] ?? null,
  get length() {
    return Object.keys(storage).length;
  },
};

beforeEach(() => {
  Object.defineProperty(window, 'localStorage', { value: localStorageMock, writable: true });
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('ApiClient', () => {
  it('sends request with bearer token', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });
    global.fetch = mockFetch as unknown as typeof fetch;

    const client = new ApiClient({
      getAccessToken: () => 'test-token',
      setAccessToken: () => {},
      onUnauthorized: async () => {},
    });

    const data = await client.request<{ ok: boolean }>('/test');
    expect(data).toEqual({ ok: true });
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/test'),
      expect.objectContaining({
        credentials: 'include',
        headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
      }),
    );
  });

  it('throws ApiError on non-ok response', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ message: 'Bad Request', code: 'BAD' }),
    });
    global.fetch = mockFetch as unknown as typeof fetch;

    const client = new ApiClient({
      getAccessToken: () => null,
      setAccessToken: () => {},
      onUnauthorized: async () => {},
    });

    await expect(client.request('/test')).rejects.toThrow(ApiError);
  });

  it('calls onUnauthorized and retries on 401', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ message: 'Unauthorized' }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) });
    global.fetch = mockFetch as unknown as typeof fetch;

    const onUnauthorized = vi.fn().mockImplementation(() => {
      // Token got refreshed
    });

    const client = new ApiClient({
      getAccessToken: () => 'old-token',
      setAccessToken: () => {},
      onUnauthorized: async () => onUnauthorized(),
    });

    const data = await client.request<{ ok: boolean }>('/test');
    expect(data).toEqual({ ok: true });
    expect(onUnauthorized).toHaveBeenCalledOnce();
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('does NOT call onUnauthorized for /auth/* paths even on 401 (Welle 12 #W12-1)', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ message: 'Invalid' }) });
    global.fetch = mockFetch as unknown as typeof fetch;

    const onUnauthorized = vi.fn();

    const client = new ApiClient({
      getAccessToken: () => null,
      setAccessToken: () => {},
      onUnauthorized: async () => onUnauthorized(),
    });

    await expect(client.request('/auth/login')).rejects.toThrow(ApiError);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('throws ApiError if retry after refresh also 401 (no infinite loop) (Welle 12 #W12-1)', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ message: 'Expired' }) })
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ message: 'Still expired' }) });
    global.fetch = mockFetch as unknown as typeof fetch;

    const onUnauthorized = vi.fn();

    const client = new ApiClient({
      getAccessToken: () => 'expired-token',
      setAccessToken: () => {},
      onUnauthorized: async () => onUnauthorized(),
    });

    await expect(client.request('/test')).rejects.toThrow(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
    expect(mockFetch).toHaveBeenCalledTimes(2); // original + retry, NO loop
  });

  it('coalesces parallel 401s into a single refresh (Welle 12 #W12-1)', async () => {
    let refreshCount = 0;
    const mockFetch = vi.fn(async (url: string) => {
      if (url.includes('/auth/refresh')) {
        refreshCount++;
        await new Promise((r) => setTimeout(r, 10));
        return { ok: true, status: 200, json: async () => ({ accessToken: 'new-token' }) };
      }
      return { ok: false, status: 401, json: async () => ({ message: 'Expired' }) };
    });

    // Welle 12 #W12-1: onUnauthorized zählt einfach — coalescing ist im performRefresh,
    // nicht im onUnauthorized. Daher testen wir hier nur, dass performRefresh den
    // refreshHandler nur 1× aufruft, auch wenn 5 parallele 401s reinkommen.
    let onUnauthorizedCalls = 0;
    const client = new ApiClient({
      getAccessToken: () => 'old-token',
      setAccessToken: () => {},
      onUnauthorized: vi.fn(async () => {
        onUnauthorizedCalls++;
        // Simulate refresh: kurz warten + return
        await new Promise((r) => setTimeout(r, 5));
      }),
    });

    // Wir monkey-patchen die interne fetch-Methode via global.fetch, dann brauchen
    // wir mockFetch NICHT für den refresh — der onUnauthorized mock zählt selbst.
    void mockFetch; // keep linter happy (mockFetch not used, only for clarity)

    // 5 parallele Requests — alle returnen 401
    global.fetch = vi.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Expired' }),
    })) as unknown as typeof fetch;

    const results = await Promise.allSettled([
      client.request('/a'),
      client.request('/b'),
      client.request('/c'),
      client.request('/d'),
      client.request('/e'),
    ]);

    // Alle rejected (mockFetch returnt 401)
    results.forEach((r) => expect(r.status).toBe('rejected'));
    // Coalescing: nur 1 refresh attempt (alle 5 calls teilen den)
    expect(onUnauthorizedCalls).toBe(1);
  });
});
