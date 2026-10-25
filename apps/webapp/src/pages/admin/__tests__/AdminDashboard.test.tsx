import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AdminDashboard } from '../AdminDashboard.js';

const mockStats = {
  totalUsers: 42,
  totalProducers: 7,
  totalGroups: 12,
  orders30d: 5,
  revenue30dCents: 12500,
  pendingVerifications: 2,
  activeUsers: 40,
};

vi.mock('../../../lib/admin.js', () => ({
  usePlatformStats: () => ({ data: mockStats, isLoading: false }),
  useAdminActivity: () => ({
    data: {
      activity: [
        {
          type: 'user_registered',
          id: 1,
          label: 'User registriert: test@example.com',
          createdAt: new Date().toISOString(),
        },
      ],
    },
    isLoading: false,
  }),
  useAdminGroups: () => ({
    data: {
      groups: [
        {
          id: 9,
          name: 'Test-Hof',
          type: 'BUSINESS',
          subcategory: 'LANDWIRTSCHAFT',
          isVerified: false,
          isActive: true,
          memberCount: 1,
          productCount: 0,
          createdAt: new Date().toISOString(),
        },
      ],
      total: 1,
    },
  }),
  useVerifyGroup: () => ({ mutate: vi.fn(), isPending: false }),
}));

function renderDash() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <AdminDashboard />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AdminDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders 5 KPI cards', async () => {
    renderDash();
    expect(screen.getByTestId('admin-dashboard')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('kpi-totalUsers')).toHaveTextContent('42');
      expect(screen.getByTestId('kpi-totalProducers')).toHaveTextContent('7');
      expect(screen.getByTestId('kpi-orders30d')).toHaveTextContent('5');
      expect(screen.getByTestId('kpi-revenue30dCents')).toHaveTextContent('125.00 €');
      expect(screen.getByTestId('kpi-pendingVerifications')).toHaveTextContent('2');
    });
  });

  it('shows activity feed and pending verifications', () => {
    renderDash();
    expect(screen.getByTestId('activity-feed')).toHaveTextContent('test@example.com');
    expect(screen.getByTestId('pending-group-9')).toHaveTextContent('Test-Hof');
    expect(screen.getByTestId('nav-users')).toBeInTheDocument();
  });

  it('has no axe violations in the loaded dashboard', async () => {
    const { container } = renderDash();
    expect(await axe(container)).toHaveNoViolations();
  });
});
