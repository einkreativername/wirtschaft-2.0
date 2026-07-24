/**
 * Municipal stats — mock data for beta (Welle 6 Plan 08 / #6.5)
 * Real aggregations after cutover; deterministic seed for stable tests.
 */

export interface MunicipalKpis {
  producers: number;
  consumers: number;
  orders30d: number;
  revenue30dCents: number;
  co2SavedKg: number;
  foodWasteAvoidedKg: number;
}

export interface MonthlyPoint {
  month: string;
  orders: number;
  revenueCents: number;
  co2Kg: number;
}

export interface ProducerBar {
  name: string;
  revenueCents: number;
  orders: number;
}

export interface CategorySlice {
  category: string;
  value: number;
}

export interface HeatmapCell {
  weekday: string; // Mo–So
  location: string;
  pickups: number;
}

export interface MunicipalDashboardData {
  region: string;
  generatedAt: string;
  mock: true;
  kpis: MunicipalKpis;
  ordersTrend: MonthlyPoint[];
  topProducers: ProducerBar[];
  categoryMix: CategorySlice[];
  co2Cumulative: MonthlyPoint[];
  pickupHeatmap: HeatmapCell[];
}

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;
const LOCATIONS = ['Marktplatz', 'Gemeindehaus', 'Bahnhof', 'Schule Nord'] as const;
const CATEGORIES = ['Gemüse', 'Obst', 'Milch', 'Brot', 'Fleisch', 'Sonstiges'] as const;
const PRODUCERS = [
  'Bio-Hof am See',
  'Bäckerei Müller',
  'Gärtnerei Grün',
  'Käserei Alpen',
  'Imkerei Sonne',
] as const;

function monthLabels(count: number): string[] {
  const now = new Date();
  const labels: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    labels.push(
      d.toLocaleDateString('de-DE', { month: 'short', year: '2-digit' }),
    );
  }
  return labels;
}

/** Deterministic pseudo-random 0..1 from string seed */
function hash01(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return (h % 1000) / 1000;
}

export function getMunicipalDashboard(region = 'Musterregion'): MunicipalDashboardData {
  const months = monthLabels(12);
  const ordersTrend: MonthlyPoint[] = months.map((month, i) => {
    const base = 40 + i * 8;
    const noise = Math.round(hash01(`${region}-o-${i}`) * 25);
    const orders = base + noise;
    return {
      month,
      orders,
      revenueCents: orders * (1800 + Math.round(hash01(`${region}-r-${i}`) * 400)),
      co2Kg: Math.round(orders * 1.4 + hash01(`${region}-c-${i}`) * 10),
    };
  });

  const topProducers: ProducerBar[] = PRODUCERS.map((name, i) => ({
    name,
    revenueCents: Math.round(120_000 - i * 18_000 + hash01(`${region}-p-${i}`) * 15_000),
    orders: Math.round(80 - i * 12 + hash01(`${region}-po-${i}`) * 20),
  })).sort((a, b) => b.revenueCents - a.revenueCents);

  const categoryMix: CategorySlice[] = CATEGORIES.map((category, i) => ({
    category,
    value: Math.round(10 + hash01(`${region}-cat-${i}`) * 40),
  }));

  let co2Run = 0;
  const co2Cumulative: MonthlyPoint[] = ordersTrend.map((p) => {
    co2Run += p.co2Kg;
    return { ...p, co2Kg: co2Run };
  });

  const pickupHeatmap: HeatmapCell[] = [];
  for (const location of LOCATIONS) {
    for (const weekday of WEEKDAYS) {
      pickupHeatmap.push({
        weekday,
        location,
        pickups: Math.round(hash01(`${region}-${location}-${weekday}`) * 40),
      });
    }
  }

  const kpis: MunicipalKpis = {
    producers: 48 + Math.round(hash01(`${region}-kp-p`) * 20),
    consumers: 620 + Math.round(hash01(`${region}-kp-c`) * 180),
    orders30d: ordersTrend.slice(-1)[0]!.orders * 4,
    revenue30dCents: ordersTrend.slice(-1)[0]!.revenueCents * 4,
    co2SavedKg: co2Run,
    foodWasteAvoidedKg: Math.round(co2Run * 0.65),
  };

  return {
    region,
    generatedAt: new Date().toISOString(),
    mock: true,
    kpis,
    ordersTrend,
    topProducers,
    categoryMix,
    co2Cumulative,
    pickupHeatmap,
  };
}
