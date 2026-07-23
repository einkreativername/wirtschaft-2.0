/**
 * geocodingService — Nominatim (OpenStreetMap) Wrapper
 *
 * - forward(q): Suche nach Adresse/Ort → Koordinaten
 * - reverse(lat, lng): Koordinaten → Adresse
 * - Rate-Limit: 1 req/sec (Nominatim Public API Policy)
 *
 * Production-Hardening (Welle 8):
 * - Self-Hosted Nominatim statt public.openstreetmap.org
 * - User-Agent Header (Nominatim verlangt identification)
 * - HTTPS-Only
 *
 * User-Agent: applications that bulk-edit or bulk-download will be blocked.
 * Max 1 request per second.
 */

const NOMINATIM_BASE = process.env.NOMINATIM_URL ?? 'https://nominatim.openstreetmap.org';
const USER_AGENT = process.env.NOMINATIM_USER_AGENT ?? 'WIRtschaft-2.0/0.1 (kontakt@wirtschaft.local)';
const MIN_INTERVAL_MS = 1100; // 1.1s für Sicherheitsmarge

export interface ForwardGeocodeResult {
  placeId: number;
  lat: number;
  lng: number;
  displayName: string;
  type?: string;
  importance?: number;
}

export interface ReverseGeocodeResult {
  placeId: number;
  lat: number;
  lng: number;
  displayName: string;
  city?: string;
  state?: string;
  country?: string;
  countryCode?: string;
}

interface NominatimSearchItem {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  type?: string;
  importance?: number;
}

interface NominatimReverseResponse {
  place_id?: number;
  lat?: string;
  lon?: string;
  display_name?: string;
  error?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

let lastRequestAt = 0;

async function rateLimitedFetch(url: string): Promise<Response> {
  const now = Date.now();
  const elapsed = now - lastRequestAt;
  if (elapsed < MIN_INTERVAL_MS) {
    await new Promise((resolve) => setTimeout(resolve, MIN_INTERVAL_MS - elapsed));
  }
  lastRequestAt = Date.now();

  return fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/json',
    },
  });
}

export const geocodingService = {
  /**
   * Forward Geocoding: query → Koordinaten
   * @param query Such-String (z.B. "Demmin", "Demmin Markt")
   * @param options.limit Max Anzahl Ergebnisse (default: 5, max: 50)
   */
  async forward(query: string, options: { limit?: number } = {}): Promise<ForwardGeocodeResult[]> {
    const limit = Math.min(options.limit ?? 5, 50);
    const params = new URLSearchParams({
      q: query,
      format: 'json',
      addressdetails: '1',
      limit: String(limit),
      countrycodes: 'de',
    });
    const url = `${NOMINATIM_BASE}/search?${params.toString()}`;

    const response = await rateLimitedFetch(url);
    if (!response.ok) {
      throw new Error(`Nominatim forward geocoding failed: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as NominatimSearchItem[];
    return data.slice(0, limit).map((item) => ({
      placeId: item.place_id,
      lat: Number(item.lat),
      lng: Number(item.lon),
      displayName: item.display_name,
      type: item.type,
      importance: item.importance,
    }));
  },

  /**
   * Reverse Geocoding: Koordinaten → Adresse
   * @returns null wenn kein Ergebnis (z.B. mitten im Meer)
   */
  async reverse(lat: number, lng: number): Promise<ReverseGeocodeResult | null> {
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      format: 'json',
      addressdetails: '1',
    });
    const url = `${NOMINATIM_BASE}/reverse?${params.toString()}`;

    const response = await rateLimitedFetch(url);
    if (!response.ok) {
      throw new Error(`Nominatim reverse geocoding failed: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as NominatimReverseResponse;
    if (data.error || !data.place_id) {
      return null;
    }

    return {
      placeId: data.place_id,
      lat: Number(data.lat),
      lng: Number(data.lon),
      displayName: data.display_name ?? '',
      city: data.address?.city ?? data.address?.town ?? data.address?.village,
      state: data.address?.state,
      country: data.address?.country,
      countryCode: data.address?.country_code,
    };
  },
};
