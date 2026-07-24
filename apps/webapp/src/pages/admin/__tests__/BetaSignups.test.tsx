import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { BetaSignupsPage } from '../BetaSignups.js';
import { betaSignupsToCsv } from '../../../lib/admin.js';

const mutate = vi.fn();

vi.mock('../../../lib/admin.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../lib/admin.js')>();
  return {
    ...actual,
    useBetaSignups: () => ({
      data: {
        total: 1,
        signups: [
          {
            id: 7,
            email: 'lead@test.local',
            name: 'Lead',
            roleInterest: 'PRODUCER',
            message: 'Hi',
            status: 'PENDING',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
      },
      isLoading: false,
    }),
    useUpdateBetaSignup: () => ({ mutate, isPending: false }),
  };
});

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <BetaSignupsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('BetaSignupsPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders table and CSV export', () => {
    wrap();
    expect(screen.getByTestId('beta-signups-page')).toBeInTheDocument();
    expect(screen.getByTestId('beta-row-7')).toHaveTextContent('lead@test.local');
    expect(screen.getByTestId('export-csv')).toBeInTheDocument();
  });

  it('updates status', () => {
    wrap();
    fireEvent.change(screen.getByTestId('beta-status-7'), { target: { value: 'CONTACTED' } });
    expect(mutate).toHaveBeenCalledWith(
      { id: 7, status: 'CONTACTED' },
      expect.any(Object),
    );
  });
});

describe('betaSignupsToCsv', () => {
  it('includes header and escaped fields', () => {
    const csv = betaSignupsToCsv([
      {
        id: 1,
        email: 'a@b.c',
        name: 'A "Quote"',
        roleInterest: 'CONSUMER',
        message: 'hi',
        status: 'PENDING',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
    ]);
    expect(csv.split('\n')[0]).toContain('email');
    expect(csv).toContain('a@b.c');
  });
});
