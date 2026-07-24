import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PlatformStats } from '../PlatformStats.js';

describe('PlatformStats', () => {
  it('renders skeletons while loading', () => {
    render(<PlatformStats isLoading />);
    expect(screen.getByTestId('platform-stats-loading')).toBeInTheDocument();
  });

  it('renders five KPI values', () => {
    render(
      <PlatformStats
        stats={{
          totalUsers: 10,
          totalProducers: 3,
          totalGroups: 4,
          orders30d: 2,
          revenue30dCents: 999,
          pendingVerifications: 1,
          activeUsers: 9,
        }}
      />,
    );
    expect(screen.getByTestId('platform-stats')).toBeInTheDocument();
    expect(screen.getByTestId('kpi-totalUsers')).toHaveTextContent('10');
    expect(screen.getByTestId('kpi-revenue30dCents')).toHaveTextContent('9.99 €');
  });
});
