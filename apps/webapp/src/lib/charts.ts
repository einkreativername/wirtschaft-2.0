/** Chart theme + formatters (Welle 6 Plan 08) */

export const CHART_COLORS = {
  primary: '#347356',
  primaryAlt: '#059669',
  secondary: '#525C56',
  accent: '#DAF0E2',
  warning: '#FBBF24',
  error: '#B3261E',
  neutral: '#767971',
  chartPalette: [
    '#347356',
    '#059669',
    '#7FB3A0',
    '#C4D9CC',
    '#525C56',
    '#767971',
    '#A8ADA5',
    '#D1D4CD',
    '#E0A87C',
    '#D17B5C',
  ],
} as const;

export const CHART_DEFAULTS = {
  margin: { top: 16, right: 16, bottom: 8, left: 8 },
  fontSize: 12,
  gridStroke: '#E1E3DB',
  axisStroke: '#767971',
  animationDuration: 400,
} as const;

export function formatCurrency(value: number, locale = 'de-DE'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(value);
}

export function formatNumber(value: number, locale = 'de-DE'): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatPercent(value: number, locale = 'de-DE'): string {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(
    value,
  );
}

/** Cents → Euro string */
export function formatCents(cents: number, locale = 'de-DE'): string {
  return formatCurrency(cents / 100, locale);
}
