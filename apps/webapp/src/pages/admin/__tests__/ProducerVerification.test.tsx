import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { ProducerVerification } from '../ProducerVerification.js';

const mutate = vi.fn();

vi.mock('../../../lib/admin.js', () => ({
  usePendingVerifications: () => ({
    data: {
      total: 1,
      items: [
        {
          id: 11,
          name: 'Bio-Hof Test',
          type: 'BUSINESS',
          subcategory: 'LANDWIRTSCHAFT',
          description: 'Regional',
          address: 'Dorf 1',
          city: 'Berlin',
          postalCode: '10115',
          latitude: 52.5,
          longitude: 13.4,
          taxId: 'DE1',
          businessRegistration: 'HRB1',
          coverImage: null,
          profileImage: null,
          memberCount: 2,
          productCount: 5,
          createdAt: new Date().toISOString(),
          createdBy: 1,
          ownerEmail: 'owner@test.local',
          ownerName: 'Owner',
          metadata: {},
        },
      ],
    },
    isLoading: false,
  }),
  useReviewVerification: () => ({ mutate, isPending: false }),
}));

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <ProducerVerification />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('ProducerVerification', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders pending card with docs preview', () => {
    renderPage();
    expect(screen.getByTestId('producer-verification')).toBeInTheDocument();
    expect(screen.getByTestId('verification-card-11')).toHaveTextContent('Bio-Hof Test');
    expect(screen.getByTestId('doc-preview')).toHaveTextContent('Steuer-ID');
  });

  it('approve sends review mutation', () => {
    renderPage();
    fireEvent.change(screen.getByTestId('notes-11'), { target: { value: 'OK' } });
    fireEvent.click(screen.getByTestId('approve-11'));
    expect(mutate).toHaveBeenCalledWith({ id: 11, decision: 'approve', notes: 'OK' });
  });

  it('reject sends review mutation', () => {
    renderPage();
    fireEvent.click(screen.getByTestId('reject-11'));
    expect(mutate).toHaveBeenCalledWith({ id: 11, decision: 'reject', notes: undefined });
  });
});
