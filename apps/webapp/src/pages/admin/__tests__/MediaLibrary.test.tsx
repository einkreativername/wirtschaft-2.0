import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { MediaLibraryPage } from '../MediaLibrary.js';

const delMutate = vi.fn();

vi.mock('../../../lib/auth-context.js', () => ({
  useAuth: () => ({ api: {}, user: { role: 'ADMIN' } }),
}));

vi.mock('../../../lib/admin.js', () => ({
  useAdminMedia: () => ({
    data: {
      total: 1,
      media: [
        {
          id: 3,
          filename: 'x.png',
          originalName: 'photo.png',
          mime: 'image/png',
          sizeBytes: 2048,
          bucket: 'default',
          ownerId: 1,
          createdAt: new Date().toISOString(),
          url: '/admin/media/3/file',
        },
      ],
    },
    isLoading: false,
  }),
  useUploadMedia: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteMedia: () => ({ mutate: delMutate, isPending: false }),
  fileToBase64: vi.fn(),
}));

describe('MediaLibraryPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders grid and detail delete', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <MediaLibraryPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId('media-library')).toBeInTheDocument();
    expect(screen.getByTestId('media-card-3')).toHaveTextContent('photo.png');
    fireEvent.click(screen.getByTestId('media-card-3'));
    expect(screen.getByTestId('media-detail')).toBeInTheDocument();
    window.confirm = vi.fn(() => true);
    fireEvent.click(screen.getByTestId('media-delete'));
    expect(delMutate).toHaveBeenCalledWith(3, expect.any(Object));
  });
});
