/**
 * api.ts — fetch-Wrapper mit Bearer + 401-Refresh
 *
 * Usage:
 *   const api = useApi(); // from context, or createApi() for direct
 *   await api.request<User>('/auth/me');
 */

export const API_BASE = (import.meta.env['VITE_API_BASE'] as string | undefined) ?? 'http://localhost:3001';

/** Absolute Basis (`http://…`) oder relativer Prefix (`/api`). */
export function isAbsoluteApiBase(apiBase: string): boolean {
  return /^https?:\/\//i.test(apiBase.trim());
}

/**
 * Pfad an die API-Basis hängen.
 * `/api` + `/auth/me` bleibt die relative URL `/api/auth/me` (kein `new URL` ohne Origin).
 */
export function joinApiUrl(apiBase: string, path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = apiBase.trim().replace(/\/+$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}`;
}

/**
 * Socket.io behandelt einen führenden Slash als Namespace (`io('/api')`), nicht als URL.
 * Relatives `VITE_API_BASE=/api` verbindet deshalb same-origin mit Pfad `/api/socket.io`,
 * damit ein Proxy mit Prefix-Strip beim Server `/socket.io` trifft.
 */
export function resolveSocketIoEndpoint(
  apiBase: string,
  pageOrigin: string,
): { url: string; path: string } {
  const base = apiBase.trim().replace(/\/+$/, '');
  if (isAbsoluteApiBase(base)) {
    return { url: base, path: '/socket.io' };
  }
  const prefix = base.startsWith('/') ? base : `/${base}`;
  const socketPath = prefix === '/' ? '/socket.io' : `${prefix}/socket.io`;
  const origin = pageOrigin.trim().replace(/\/+$/, '');
  return {
    url: /^https?:\/\//i.test(origin) ? origin : 'http://localhost',
    path: socketPath,
  };
}

export class ApiError extends Error {
  public status: number;
  public code: string;
  public details: unknown;
  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * W13-1: NetworkError — typisierter Fehler für Network-Failures
 * (Server nicht erreichbar, CORS, DNS-Failure, offline).
 * Wird vom ApiClient geworfen, wenn der zugrundeliegende `fetch` einen TypeError wirft.
 * Erkennbar am `name === 'NetworkError'` und/oder `instanceof NetworkError`.
 */
export class NetworkError extends Error {
  public originalError: unknown;
  constructor(message: string, originalError?: unknown) {
    super(message);
    this.name = 'NetworkError';
    this.originalError = originalError;
  }
}

export interface ApiClientOptions {
  getAccessToken: () => string | null;
  setAccessToken: (token: string | null) => void;
  onUnauthorized: () => Promise<unknown>;
}

export class ApiClient {
  private accessToken: string | null = null;
  private refreshHandler: () => Promise<unknown>;
  // Welle 12 #W12-1: Refresh-Coalescing. Wenn mehrere parallele 401s kommen,
  // soll nur ein einziger Refresh-Request laufen, nicht N.
  private refreshInFlight: Promise<void> | null = null;

  constructor(opts: ApiClientOptions) {
    this.accessToken = opts.getAccessToken();
    this.refreshHandler = opts.onUnauthorized;
  }

  setToken(token: string | null) {
    this.accessToken = token;
  }

  private async performRefresh(): Promise<unknown> {
    // Falls schon ein Refresh läuft: warte auf den, statt einen neuen zu starten
    if (this.refreshInFlight) {
      await this.refreshInFlight;
      return;
    }
    const promise = (async () => {
      try {
        await this.refreshHandler();
      } finally {
        this.refreshInFlight = null;
      }
    })();
    this.refreshInFlight = promise;
    await promise;
  }

  async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await this.fetch(path, init);
    if (response.status === 401 && !path.startsWith('/auth/')) {
      try {
        await this.performRefresh();
        const retry = await this.fetch(path, init);
        return this.parse<T>(retry);
      } catch {
        throw new ApiError('Unauthorized', 401, 'UNAUTHORIZED');
      }
    }
    return this.parse<T>(response);
  }

  private async fetch(path: string, init: RequestInit): Promise<Response> {
    let response: Response;
    try {
      response = await fetch(joinApiUrl(API_BASE, path), {
        ...init,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(this.accessToken ? { Authorization: `Bearer ${this.accessToken}` } : {}),
          ...((init.headers as Record<string, string> | undefined) ?? {}),
        },
      });
    } catch (err) {
      // W13-1: Network-Failure als typisierten NetworkError werfen, nicht generic Error.
      // Browser-`fetch` wirft TypeError("Failed to fetch" / "Load failed") bei Netzwerkfehlern.
      if (err instanceof TypeError) {
        throw new NetworkError(`Network request failed: ${path}`, err);
      }
      throw err;
    }
    return response;
  }

  private async parse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      let payload: { message?: string; code?: string; details?: unknown } = {};
      try {
        payload = await response.json();
      } catch {
        // ignore
      }
      throw new ApiError(
        payload.message ?? `Request failed with status ${response.status}`,
        response.status,
        payload.code ?? 'UNKNOWN',
        payload.details,
      );
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }
}
