/**
 * Plausible-Service-Tests (Welle 11 #11-6)
 *
 * Testet:
 *  - isPlausibleConfigured() folgt env-Vars
 *  - getTopEvents() liefert leeres Result wenn nicht konfiguriert
 *  - getTopEvents() merged und sortiert Daten wenn konfiguriert (mock fetch)
 *  - getTopEvents() period-Fallback auf '7d' bei ungültigen Werten
 *  - getTopEvents() Trend nur wenn event gesetzt
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('plausibleService', () => {
  const ORIGINAL_ENV = { ...process.env };
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetModules();
    fetchMock = vi.fn();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).fetch = fetchMock;
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.restoreAllMocks();
  });

  describe('isPlausibleConfigured', () => {
    it('returns false when no env vars set', async () => {
      delete process.env.PLAUSIBLE_API_KEY;
      delete process.env.PLAUSIBLE_SITE_ID;
      const { isPlausibleConfigured } = await import('../plausibleService.js');
      expect(isPlausibleConfigured()).toBe(false);
    });

    it('returns false when only API_KEY set', async () => {
      process.env.PLAUSIBLE_API_KEY = 'test-key';
      delete process.env.PLAUSIBLE_SITE_ID;
      const { isPlausibleConfigured } = await import('../plausibleService.js');
      expect(isPlausibleConfigured()).toBe(false);
    });

    it('returns true when both env vars set', async () => {
      process.env.PLAUSIBLE_API_KEY = 'test-key';
      process.env.PLAUSIBLE_SITE_ID = 'wirtschaft.local';
      const { isPlausibleConfigured } = await import('../plausibleService.js');
      expect(isPlausibleConfigured()).toBe(true);
    });
  });

  describe('getTopEvents', () => {
    it('returns empty result with configured=false when Plausible not set', async () => {
      delete process.env.PLAUSIBLE_API_KEY;
      delete process.env.PLAUSIBLE_SITE_ID;
      const { getTopEvents } = await import('../plausibleService.js');
      const result = await getTopEvents('7d');
      expect(result.configured).toBe(false);
      expect(result.events).toEqual([]);
      expect(result.trend).toBeUndefined();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns sorted events from Plausible when configured', async () => {
      process.env.PLAUSIBLE_API_KEY = 'test-key';
      process.env.PLAUSIBLE_SITE_ID = 'wirtschaft.local';

      // URLSearchParams encodes the colon in "event:name" as %3A
      const eventParam = encodeURIComponent('event:name');
      // Mock: signup=10, login=42, review_created=3
      fetchMock.mockImplementation(async (url: string) => {
        if (url.includes(`${eventParam}=signup`)) {
          return {
            ok: true,
            json: async () => ({ results: { metrics: { signup: 10 } } }),
          };
        }
        if (url.includes(`${eventParam}=login`)) {
          return {
            ok: true,
            json: async () => ({ results: { metrics: { login: 42 } } }),
          };
        }
        if (url.includes(`${eventParam}=review_created`)) {
          return {
            ok: true,
            json: async () => ({ results: { metrics: { review_created: 3 } } }),
          };
        }
        return {
          ok: true,
          json: async () => ({ results: { metrics: {} } }),
        };
      });

      const { getTopEvents } = await import('../plausibleService.js');
      const result = await getTopEvents('7d');
      expect(result.configured).toBe(true);
      expect(result.period).toBe('7d');
      // Sorted desc by count
      expect(result.events).toEqual([
        { name: 'login', count: 42 },
        { name: 'signup', count: 10 },
        { name: 'review_created', count: 3 },
      ]);
    });

    it('skips events with count 0 (no noise)', async () => {
      process.env.PLAUSIBLE_API_KEY = 'test-key';
      process.env.PLAUSIBLE_SITE_ID = 'wirtschaft.local';

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({ results: { metrics: {} } }),
      });

      const { getTopEvents } = await import('../plausibleService.js');
      const result = await getTopEvents('7d');
      expect(result.events).toEqual([]);
    });

    it('falls back to 7d when invalid period provided', async () => {
      process.env.PLAUSIBLE_API_KEY = 'test-key';
      process.env.PLAUSIBLE_SITE_ID = 'wirtschaft.local';

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({ results: { metrics: {} } }),
      });

      const { getTopEvents } = await import('../plausibleService.js');
      // @ts-expect-error: testing runtime fallback for invalid input
      const result = await getTopEvents('invalid');
      expect(result.period).toBe('7d');
    });

    it('fetches trend when event filter is provided', async () => {
      process.env.PLAUSIBLE_API_KEY = 'test-key';
      process.env.PLAUSIBLE_SITE_ID = 'wirtschaft.local';

      let aggregateCallCount = 0;
      fetchMock.mockImplementation(async (url: string) => {
        if (url.includes('/stats/timeseries')) {
          return {
            ok: true,
            json: async () => ({
              results: [
                { date: '2026-08-01', metrics: { signup: 3 } },
                { date: '2026-08-02', metrics: { signup: 5 } },
                { date: '2026-08-03', metrics: { signup: 2 } },
              ],
            }),
          };
        }
        if (url.includes('/stats/aggregate')) {
          aggregateCallCount += 1;
          return {
            ok: true,
            json: async () => ({ results: { metrics: { signup: 10 } } }),
          };
        }
        return { ok: true, json: async () => ({ results: { metrics: {} } }) };
      });

      const { getTopEvents } = await import('../plausibleService.js');
      const result = await getTopEvents('7d', 'signup');
      expect(aggregateCallCount).toBeGreaterThan(0);
      expect(result.trend).toBeDefined();
      expect(result.trend).toEqual([
        { date: '2026-08-01', count: 3 },
        { date: '2026-08-02', count: 5 },
        { date: '2026-08-03', count: 2 },
      ]);
    });

    it('omits trend when no event filter provided', async () => {
      process.env.PLAUSIBLE_API_KEY = 'test-key';
      process.env.PLAUSIBLE_SITE_ID = 'wirtschaft.local';

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({ results: { metrics: {} } }),
      });

      const { getTopEvents } = await import('../plausibleService.js');
      const result = await getTopEvents('7d');
      expect(result.trend).toBeUndefined();
    });

    it('handles Plausible API errors gracefully (skips failed events)', async () => {
      process.env.PLAUSIBLE_API_KEY = 'test-key';
      process.env.PLAUSIBLE_SITE_ID = 'wirtschaft.local';

      const eventParam = encodeURIComponent('event:name');
      fetchMock.mockImplementation(async (url: string) => {
        if (url.includes(`${eventParam}=signup`)) {
          return { ok: true, json: async () => ({ results: { metrics: { signup: 7 } } }) };
        }
        if (url.includes(`${eventParam}=login`)) {
          return { ok: false, status: 500, text: async () => 'oops' };
        }
        return { ok: true, json: async () => ({ results: { metrics: {} } }) };
      });

      const { getTopEvents } = await import('../plausibleService.js');
      const result = await getTopEvents('7d');
      // signup made it through, login was skipped (no zero-entries)
      expect(result.events.find((e) => e.name === 'signup')).toEqual({ name: 'signup', count: 7 });
      expect(result.events.find((e) => e.name === 'login')).toBeUndefined();
    });
  });
});
