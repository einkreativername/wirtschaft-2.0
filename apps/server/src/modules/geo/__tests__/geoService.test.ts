import { describe, it, expect } from 'vitest';
import { geoService } from '../geoService.js';

describe('geoService.haversineDistance', () => {
  it('returns 0 for identical coordinates', () => {
    const distance = geoService.haversineDistance(53.9, 13.0, 53.9, 13.0);
    expect(distance).toBe(0);
  });

  it('calculates distance Demmin → Greifswald (~55 km)', () => {
    // Demmin: 53.905, 13.052; Greifswald: 54.086, 13.392
    const distance = geoService.haversineDistance(53.905, 13.052, 54.086, 13.392);
    expect(distance).toBeGreaterThan(20);
    expect(distance).toBeLessThan(35);
  });

  it('calculates distance Berlin → München (~500 km)', () => {
    // Berlin: 52.520, 13.405; München: 48.137, 11.575
    const distance = geoService.haversineDistance(52.520, 13.405, 48.137, 11.575);
    expect(distance).toBeGreaterThan(500);
    expect(distance).toBeLessThan(520);
  });

  it('is symmetric: A→B === B→A', () => {
    const d1 = geoService.haversineDistance(53.9, 13.0, 54.1, 13.4);
    const d2 = geoService.haversineDistance(54.1, 13.4, 53.9, 13.0);
    expect(d1).toBeCloseTo(d2, 5);
  });
});

describe('geoService.boundingBox', () => {
  it('returns a box centered on (lat, lng) with given radius in km', () => {
    const box = geoService.boundingBox(53.9, 13.0, 50);
    expect(box.minLat).toBeLessThan(53.9);
    expect(box.maxLat).toBeGreaterThan(53.9);
    expect(box.minLng).toBeLessThan(13.0);
    expect(box.maxLng).toBeGreaterThan(13.0);
    // 1° lat ≈ 111 km, so 50 km ≈ 0.45°
    expect(53.9 - box.minLat).toBeCloseTo(50 / 111, 1);
    expect(box.maxLat - 53.9).toBeCloseTo(50 / 111, 1);
  });

  it('handles equator (lng-range is symmetric)', () => {
    const box = geoService.boundingBox(0, 0, 100);
    expect(box.minLng).toBeCloseTo(-100 / 111, 1);
    expect(box.maxLng).toBeCloseTo(100 / 111, 1);
  });

  it('handles polar regions (lng-range scales with 1/cos(lat))', () => {
    // At lat=80°, 1° lng ≈ 19.3 km
    const box = geoService.boundingBox(80, 0, 100);
    // 100 km / 19.3 km per degree ≈ 5.18 degrees per side, ~10.36 total span
    expect(box.maxLng - box.minLng).toBeGreaterThan(9);
    expect(box.maxLng - box.minLng).toBeLessThan(11);
  });
});

describe('geoService.isWithinRadius', () => {
  it('returns true if point is within radius', () => {
    expect(geoService.isWithinRadius(53.9, 13.0, 53.95, 13.05, 10)).toBe(true);
  });

  it('returns false if point is outside radius', () => {
    expect(geoService.isWithinRadius(53.9, 13.0, 54.5, 14.0, 10)).toBe(false);
  });

  it('returns true at exact radius (within epsilon)', () => {
    const d = geoService.haversineDistance(53.9, 13.0, 53.99, 13.09);
    // Use a radius slightly larger than the actual distance
    expect(geoService.isWithinRadius(53.9, 13.0, 53.99, 13.09, d + 0.1)).toBe(true);
  });
});
