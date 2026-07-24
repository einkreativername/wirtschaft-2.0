import { describe, it, expect } from 'vitest';
import {
  CHART_COLORS,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatCents,
} from '../charts.js';

describe('charts helpers', () => {
  it('exports palette with 10+ colors', () => {
    expect(CHART_COLORS.chartPalette.length).toBeGreaterThanOrEqual(10);
    expect(CHART_COLORS.primary).toMatch(/^#/);
  });

  it('formats currency de-DE', () => {
    expect(formatCurrency(1234.5, 'de-DE')).toMatch(/1\.234,50/);
  });

  it('formats cents', () => {
    expect(formatCents(999, 'de-DE')).toMatch(/9,99/);
  });

  it('formats number and percent', () => {
    expect(formatNumber(1200, 'de-DE')).toMatch(/1\.200/);
    expect(formatPercent(0.125, 'de-DE')).toMatch(/%/);
  });
});
