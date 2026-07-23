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
});
