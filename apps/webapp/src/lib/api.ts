/**
 * api.ts — fetch-Wrapper mit Bearer + 401-Refresh
 *
 * Usage:
 *   const api = useApi(); // from context, or createApi() for direct
 *   await api.request<User>('/auth/me');
 */

export const API_BASE = (import.meta.env['VITE_API_BASE'] as string | undefined) ?? 'http://localhost:3001';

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

export interface ApiClientOptions {
  getAccessToken: () => string | null;
  setAccessToken: (token: string | null) => void;
  onUnauthorized: () => Promise<void>;
}

export class ApiClient {
  private accessToken: string | null = null;
  private refreshHandler: () => Promise<void>;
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

  private async performRefresh(): Promise<void> {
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
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(this.accessToken ? { Authorization: `Bearer ${this.accessToken}` } : {}),
        ...((init.headers as Record<string, string> | undefined) ?? {}),
      },
    });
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
