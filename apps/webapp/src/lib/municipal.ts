import { useQuery } from '@tanstack/react-query';
import { useAuth } from './auth-context.js';

export interface MunicipalDashboardData {
  region: string;
  generatedAt: string;
  mock: boolean;
  kpis: {
    producers: number;
    consumers: number;
    orders30d: number;
    revenue30dCents: number;
    co2SavedKg: number;
    foodWasteAvoidedKg: number;
  };
  ordersTrend: Array<{ month: string; orders: number; revenueCents: number; co2Kg: number }>;
  topProducers: Array<{ name: string; revenueCents: number; orders: number }>;
  categoryMix: Array<{ category: string; value: number }>;
  co2Cumulative: Array<{ month: string; orders: number; revenueCents: number; co2Kg: number }>;
  pickupHeatmap: Array<{ weekday: string; location: string; pickups: number }>;
}

export function useMunicipalDashboard(region = 'Musterregion') {
  const { api, user } = useAuth();
  const allowed = user?.role === 'MUNICIPAL' || user?.role === 'ADMIN';
  return useQuery({
    queryKey: ['municipal', 'dashboard', region],
    queryFn: () =>
      api.request<MunicipalDashboardData>(
        `/municipal/dashboard?region=${encodeURIComponent(region)}`,
      ),
    enabled: allowed,
    staleTime: 60_000,
  });
}
