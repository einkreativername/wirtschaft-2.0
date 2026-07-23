import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useParams } from 'react-router-dom';
import { TestProviders } from '@/__tests__/TestProviders';
import { ProducerOrdersKanbanPage } from '../ProducerOrdersKanbanPage';

vi.mock('@/lib/orders', () => ({
  useProducerOrders: vi.fn(),
  useUpdateOrderStatus: vi.fn(() => ({ mutate: vi.fn() })),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useParams: vi.fn() };
});

const { useProducerOrders } = await import('@/lib/orders');

describe('ProducerOrdersKanbanPage', () => {
  it('shows loading skeleton when isLoading', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ groupId: '1' });
    (useProducerOrders as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined, isLoading: true });
    const { container } = render(<TestProviders><ProducerOrdersKanbanPage /></TestProviders>);
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0);
  });

  it('renders 5 kanban columns', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ groupId: '1' });
    (useProducerOrders as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { orders: [] }, isLoading: false });
    render(<TestProviders><ProducerOrdersKanbanPage /></TestProviders>);
    expect(screen.getByTestId('kanban-column-PENDING')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-column-CONFIRMED')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-column-PREPARING')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-column-READY')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-column-COMPLETED')).toBeInTheDocument();
  });

  it('places orders in correct columns by status', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ groupId: '1' });
    (useProducerOrders as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        orders: [
          { id: 201, consumerId: 1, consumerName: 'Anna', status: 'PENDING', totalCents: 1000, itemCount: 2, createdAt: new Date().toISOString() },
          { id: 202, consumerId: 2, consumerName: 'Bob', status: 'CONFIRMED', totalCents: 2000, itemCount: 4, createdAt: new Date().toISOString() },
          { id: 203, consumerId: 3, consumerName: 'Carla', status: 'PENDING', totalCents: 3000, itemCount: 6, createdAt: new Date().toISOString() },
        ],
      },
      isLoading: false,
    });
    render(<TestProviders><ProducerOrdersKanbanPage /></TestProviders>);
    // 2 orders in PENDING, 1 in CONFIRMED
    expect(screen.getByTestId('kanban-count-PENDING')).toHaveTextContent('2');
    expect(screen.getByTestId('kanban-count-CONFIRMED')).toHaveTextContent('1');
    expect(screen.getByTestId('kanban-count-PREPARING')).toHaveTextContent('0');
    expect(screen.getByTestId('kanban-card-201')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-card-203')).toBeInTheDocument();
  });
});
