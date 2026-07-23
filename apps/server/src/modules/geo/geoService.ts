/**
 * geoService — Haversine + Bounding-Box für Geo-Queries
 *
 * Pure functions, keine DB-Abhängigkeit.
 * - haversineDistance: Luftlinie zwischen 2 Punkten (in km)
 * - boundingBox: Bounding-Box um (lat, lng) mit Radius in km
 * - isWithinRadius: Check ob Punkt innerhalb Radius
 *
 * Erdradius: 6371 km (Mean Radius nach IUGG)
 * 1° lat ≈ 111 km
 * 1° lng ≈ 111 * cos(lat) km
 */

const EARTH_RADIUS_KM = 6371;
const KM_PER_DEGREE_LAT = 111;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export const geoService = {
  /**
   * Haversine-Distanz zwischen 2 Koordinaten in km.
   */
  haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const dLat = toRadians(lat2 - lat1);
    const dLng = toRadians(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return EARTH_RADIUS_KM * c;
  },

  /**
   * Bounding-Box um (centerLat, centerLng) mit radiusKm.
   * Lng-Spanne skaliert mit 1/cos(lat) (an Polen größer).
   */
  boundingBox(centerLat: number, centerLng: number, radiusKm: number): BoundingBox {
    const dLat = radiusKm / KM_PER_DEGREE_LAT;
    const cosLat = Math.cos(toRadians(centerLat));
    // Vermeide Division durch 0 an exakten Polen
    const safeCos = Math.max(Math.abs(cosLat), 0.0001) * Math.sign(cosLat || 1);
    const dLng = radiusKm / (KM_PER_DEGREE_LAT * Math.abs(safeCos));
    return {
      minLat: centerLat - dLat,
      maxLat: centerLat + dLat,
      minLng: centerLng - dLng,
      maxLng: centerLng + dLng,
    };
  },

  /**
   * Check ob (lat2, lng2) innerhalb radiusKm von (lat1, lng1).
   */
  isWithinRadius(lat1: number, lng1: number, lat2: number, lng2: number, radiusKm: number): boolean {
    return this.haversineDistance(lat1, lng1, lat2, lng2) <= radiusKm;
  },
};
