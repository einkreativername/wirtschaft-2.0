import { describe, it, expect } from 'vitest';
import { getMunicipalDashboard } from '../municipalStatsService.js';

describe('getMunicipalDashboard', () => {
  it('returns mock flag and stable shape', () => {
    const data = getMunicipalDashboard('Teststadt');
    expect(data.mock).toBe(true);
    expect(data.region).toBe('Teststadt');
    expect(data.kpis.producers).toBeGreaterThan(0);
    expect(data.ordersTrend).toHaveLength(12);
    expect(data.topProducers.length).toBeGreaterThanOrEqual(3);
    expect(data.categoryMix.length).toBeGreaterThanOrEqual(4);
    expect(data.co2Cumulative.length).toBe(12);
    expect(data.pickupHeatmap.length).toBe(4 * 7);
  });

  it('is deterministic for same region', () => {
    const a = getMunicipalDashboard('Alpha');
    const b = getMunicipalDashboard('Alpha');
    expect(a.kpis).toEqual(b.kpis);
    expect(a.ordersTrend).toEqual(b.ordersTrend);
  });

  it('varies by region seed', () => {
    const a = getMunicipalDashboard('Alpha');
    const b = getMunicipalDashboard('Beta');
    expect(a.kpis.producers).not.toBe(b.kpis.producers);
  });
});
