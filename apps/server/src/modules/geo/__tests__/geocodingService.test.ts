import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { geocodingService } from '../geocodingService.js';

const mockFetch = vi.fn();

beforeEach(() => {
  mockFetch.mockReset();
  global.fetch = mockFetch as unknown as typeof fetch;
});

afterEach(() => {
  vi.useRealTimers();
});

describe('geocodingService.forward', () => {
  it('queries Nominatim with the search query and returns first result', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        {
          place_id: 123,
          lat: '53.905',
          lon: '13.052',
          display_name: 'Demmin, Mecklenburg-Vorpommern, Deutschland',
          type: 'town',
          importance: 0.7,
        },
      ],
    });

    const results = await geocodingService.forward('Demmin');
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      placeId: 123,
      lat: 53.905,
      lng: 13.052,
      displayName: 'Demmin, Mecklenburg-Vorpommern, Deutschland',
      type: 'town',
    });

    expect(mockFetch).toHaveBeenCalledOnce();
    const [url] = mockFetch.mock.calls[0];
    expect(url).toContain('nominatim.openstreetmap.org/search');
    expect(url).toContain('q=Demmin');
    expect(url).toContain('format=json');
  });

  it('returns empty array when Nominatim returns no results', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    });

    const results = await geocodingService.forward('XyzzyNotARealPlace12345');
    expect(results).toEqual([]);
  });

  it('throws on Nominatim error response', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500, statusText: 'Internal Server Error' });

    await expect(geocodingService.forward('Demmin')).rejects.toThrow(/Nominatim/);
  });

  it('limits results to the limit parameter', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => Array.from({ length: 10 }, (_, i) => ({
        place_id: i,
        lat: '53.9',
        lon: '13.0',
        display_name: `Place ${i}`,
        type: 'town',
        importance: 0.5,
      })),
    });

    const results = await geocodingService.forward('Mecklenburg', { limit: 3 });
    expect(results).toHaveLength(3);

    const [url] = mockFetch.mock.calls[0];
    expect(url).toContain('limit=3');
  });
});

describe('geocodingService.reverse', () => {
  it('queries Nominatim reverse and returns location info', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        place_id: 456,
        lat: '53.905',
        lon: '13.052',
        display_name: 'Demmin, Mecklenburg-Vorpommern, Deutschland',
        address: {
          city: 'Demmin',
          state: 'Mecklenburg-Vorpommern',
          country: 'Deutschland',
          country_code: 'de',
        },
      }),
    });

    const result = await geocodingService.reverse(53.905, 13.052);
    expect(result).toMatchObject({
      placeId: 456,
      lat: 53.905,
      lng: 13.052,
      displayName: 'Demmin, Mecklenburg-Vorpommern, Deutschland',
      city: 'Demmin',
      state: 'Mecklenburg-Vorpommern',
      country: 'Deutschland',
      countryCode: 'de',
    });

    const [url] = mockFetch.mock.calls[0];
    expect(url).toContain('nominatim.openstreetmap.org/reverse');
    expect(url).toContain('lat=53.905');
    expect(url).toContain('lon=13.052');
  });

  it('returns null when reverse geocoding has no result', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ error: 'Unable to geocode' }),
    });

    const result = await geocodingService.reverse(0, 0);
    expect(result).toBeNull();
  });
});

describe('geocodingService rate-limiting', () => {
  it('respects 1 req/sec rate-limit between consecutive calls', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        place_id: 1, lat: '53.9', lon: '13.0', display_name: 'X',
        address: { city: 'X', state: 'X', country: 'X', country_code: 'de' },
      }),
    });

    const start = Date.now();
    await geocodingService.reverse(53.9, 13.0);
    await geocodingService.reverse(53.9, 13.0);
    const elapsed = Date.now() - start;

    // 2 requests, should take ≥ 1000ms (1s rate-limit)
    expect(elapsed).toBeGreaterThanOrEqual(900); // small epsilon
  });
});
