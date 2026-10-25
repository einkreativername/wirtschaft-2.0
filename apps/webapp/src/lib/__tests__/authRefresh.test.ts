import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { refreshAccessToken, resetAuthRefreshState } from '../authRefresh.js';
import { API_BASE } from '../api.js';

describe('refreshAccessToken', () => {
  beforeEach(() => {
    resetAuthRefreshState();
  });

  afterEach(() => {
    resetAuthRefreshState();
    vi.restoreAllMocks();
  });

  it('shares one in-flight refresh across parallel callers', async () => {
    let resolveFetch: (value: Response) => void = () => {};
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.fn(() => pending);
    vi.stubGlobal('fetch', fetchMock);

    const first = refreshAccessToken();
    const second = refreshAccessToken();
    const third = refreshAccessToken();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/auth/refresh`,
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );

    resolveFetch({
      ok: false,
      status: 401,
      json: async () => ({ message: 'no session' }),
    } as Response);

    await expect(Promise.all([first, second, third])).resolves.toEqual([null, null, null]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not refresh again after a failed attempt in the same page load', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ message: 'no session' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    await refreshAccessToken();
    await refreshAccessToken();
    await refreshAccessToken();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('starts a new refresh when force is set', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ message: 'no session' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    await refreshAccessToken();
    await refreshAccessToken({ force: true });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
