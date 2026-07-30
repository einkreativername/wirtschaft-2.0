import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MunicipalProfileForm } from '../MunicipalProfileForm.js';

const mockProfile = {
  id: 1,
  userId: 100,
  municipality: 'Konstanz',
  municipalityCode: '08335000',
  district: 'Konstanz',
  state: 'BW',
  contactPerson: 'Maria Müller',
  contactEmail: 'wirtschaft@konstanz.de',
  contactPhone: '+49 7531 1234',
  phoneOffice: '07531 800-0',
  department: 'Wirtschaftsförderung',
  isVerified: true,
  serviceZipCodes: ['78462', '78464'],
  serviceAreaGeo: null,
  registeredProducers: 0,
  registeredConsumers: 0,
  monthlyOrders: 0,
  co2SavedKg: 0,
  pilotRegionId: 1,
  createdAt: '2026-01-01',
  updatedAt: '2026-07-30',
};

vi.mock('../../../lib/municipal.js', () => ({
  useMunicipalProfile: () => ({
    data: { profile: mockProfile },
    isLoading: false,
    isError: false,
  }),
  useUpdateMunicipalProfile: () => ({
    mutate: vi.fn(),
    mutateAsync: vi.fn().mockResolvedValue({ profile: mockProfile }),
    isPending: false,
  }),
}));

function renderForm() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MunicipalProfileForm />
    </QueryClientProvider>,
  );
}

describe('MunicipalProfileForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders all fields with profile values', () => {
    renderForm();
    expect(screen.getByTestId('municipal-profile-form')).toBeInTheDocument();
    expect(screen.getByTestId('muni-municipality')).toHaveValue('Konstanz');
    expect(screen.getByTestId('muni-code')).toHaveValue('08335000');
    expect(screen.getByTestId('muni-district')).toHaveValue('Konstanz');
    expect(screen.getByTestId('muni-state')).toHaveValue('BW');
    expect(screen.getByTestId('muni-department')).toHaveValue('Wirtschaftsförderung');
    expect(screen.getByTestId('muni-contact-person')).toHaveValue('Maria Müller');
    expect(screen.getByTestId('muni-contact-email')).toHaveValue('wirtschaft@konstanz.de');
  });

  it('renders existing zip codes as badges', () => {
    renderForm();
    expect(screen.getByText('78462')).toBeInTheDocument();
    expect(screen.getByText('78464')).toBeInTheDocument();
  });

  it('rejects invalid zip code on add', () => {
    renderForm();
    const input = screen.getByTestId('muni-zip-input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1234' } });
    fireEvent.click(screen.getByTestId('muni-zip-add'));
    expect(screen.getByTestId('muni-error')).toHaveTextContent(/Ungültige PLZ/);
  });

  it('adds valid zip code', () => {
    renderForm();
    const input = screen.getByTestId('muni-zip-input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '78465' } });
    fireEvent.click(screen.getByTestId('muni-zip-add'));
    expect(screen.getByText('78465')).toBeInTheDocument();
    expect(input.value).toBe('');
  });

  it('removes zip code via badge close', () => {
    renderForm();
    expect(screen.getByText('78462')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('muni-zip-remove-78462'));
    expect(screen.queryByText('78462')).not.toBeInTheDocument();
  });

  it('submits with PATCH /municipal/profile', async () => {
    renderForm();
    fireEvent.click(screen.getByTestId('muni-save'));
    await waitFor(() => {
      expect(screen.getByTestId('muni-success')).toBeInTheDocument();
    });
  });
});
