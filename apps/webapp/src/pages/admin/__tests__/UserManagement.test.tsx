import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { UserManagement } from '../UserManagement.js';

const users = [
  {
    id: 1,
    email: 'alice@wirtschaft.local',
    firstName: 'Alice',
    lastName: 'A',
    role: 'CONSUMER',
    isActive: true,
    onboarded: true,
    emailVerified: true,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  },
  {
    id: 2,
    email: 'bob@wirtschaft.local',
    firstName: 'Bob',
    lastName: 'B',
    role: 'PRODUCER',
    isActive: false,
    onboarded: false,
    emailVerified: false,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  },
];

const updateMutate = vi.fn();
const deleteMutate = vi.fn();
const bulkMutate = vi.fn();
const statusMutate = vi.fn();
const auditMutate = vi.fn();

vi.mock('../../../lib/admin.js', () => ({
  useAdminUsers: () => ({
    data: { users, total: 2, limit: 50, offset: 0 },
    isLoading: false,
  }),
  useUpdateAdminUser: () => ({ mutate: updateMutate, isPending: false }),
  useDeleteAdminUser: () => ({ mutate: deleteMutate, isPending: false }),
  useBulkSetActive: () => ({ mutate: bulkMutate, isPending: false }),
  useSetUserStatus: () => ({ mutate: statusMutate, mutateAsync: statusMutate, isPending: false }),
  useAuditLog: () => ({
    data: { entries: [], total: 0 },
    isLoading: false,
  }),
}));

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <UserManagement />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('UserManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders user table rows', () => {
    renderPage();
    expect(screen.getByTestId('user-management')).toBeInTheDocument();
    expect(screen.getByTestId('user-row-1')).toHaveTextContent('alice@wirtschaft.local');
    expect(screen.getByTestId('user-row-2')).toHaveTextContent('bob@wirtschaft.local');
  });

  it('opens detail drawer on view', async () => {
    renderPage();
    fireEvent.click(screen.getByTestId('view-1'));
    await waitFor(() => {
      expect(screen.getByTestId('user-detail-drawer')).toBeInTheDocument();
      expect(screen.getByTestId('user-detail-drawer')).toHaveTextContent('alice@wirtschaft.local');
    });
  });

  it('deactivates user via row action', () => {
    renderPage();
    fireEvent.click(screen.getByTestId('deactivate-1'));
    expect(updateMutate).toHaveBeenCalledWith(
      { id: 1, isActive: false },
      expect.objectContaining({ onError: expect.any(Function) }),
    );
  });

  it('bulk activate sends selected ids', () => {
    renderPage();
    fireEvent.click(screen.getByTestId('select-all'));
    fireEvent.click(screen.getByTestId('bulk-activate'));
    expect(bulkMutate).toHaveBeenCalledWith(
      { userIds: [1, 2], isActive: true },
      expect.any(Object),
    );
  });
});
