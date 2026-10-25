import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

vi.mock('@/lib/auth-context', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual<typeof import('@tanstack/react-query')>('@tanstack/react-query');
  return {
    ...actual,
    useQuery: vi.fn(),
    useMutation: vi.fn(),
    useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn() })),
  };
});

import { useAuth } from '@/lib/auth-context';
import { useQuery } from '@tanstack/react-query';
import { useOpenOrdersCount } from '../orders';

const useAuthMock = useAuth as unknown as ReturnType<typeof vi.fn>;
const useQueryMock = useQuery as unknown as ReturnType<typeof vi.fn>;

function makeOrder(status: string, id = 1) {
  return {
    id,
    groupId: 1,
    groupName: 'Test Group',
    status,
    totalCents: 1000,
    itemCount: 1,
    createdAt: '2026-08-01T00:00:00Z',
  };
}

describe('useOpenOrdersCount (W12-14)', () => {
  it('returns 0 when query has no data', () => {
    useAuthMock.mockReturnValue({ api: {} });
    useQueryMock.mockReturnValue({ data: undefined });
    const { result } = renderHook(() => useOpenOrdersCount());
    expect(result.current).toBe(0);
  });

  it('returns 0 when orders list is empty', () => {
    useAuthMock.mockReturnValue({ api: {} });
    useQueryMock.mockReturnValue({ data: { orders: [] } });
    const { result } = renderHook(() => useOpenOrdersCount());
    expect(result.current).toBe(0);
  });

  it('counts all non-terminal orders (NEW, CONFIRMED, READY, IN_PREPARATION, SHIPPED)', () => {
    useAuthMock.mockReturnValue({ api: {} });
    useQueryMock.mockReturnValue({
      data: {
        orders: [
          makeOrder('NEW', 1),
          makeOrder('CONFIRMED', 2),
          makeOrder('IN_PREPARATION', 3),
          makeOrder('READY', 4),
          makeOrder('SHIPPED', 5),
        ],
      },
    });
    const { result } = renderHook(() => useOpenOrdersCount());
    expect(result.current).toBe(5);
  });

  it('excludes DELIVERED orders from count', () => {
    useAuthMock.mockReturnValue({ api: {} });
    useQueryMock.mockReturnValue({
      data: {
        orders: [
          makeOrder('NEW', 1),
          makeOrder('DELIVERED', 2),
          makeOrder('CONFIRMED', 3),
        ],
      },
    });
    const { result } = renderHook(() => useOpenOrdersCount());
    expect(result.current).toBe(2);
  });

  it('excludes CANCELLED orders from count', () => {
    useAuthMock.mockReturnValue({ api: {} });
    useQueryMock.mockReturnValue({
      data: {
        orders: [
          makeOrder('NEW', 1),
          makeOrder('CANCELLED', 2),
          makeOrder('CONFIRMED', 3),
        ],
      },
    });
    const { result } = renderHook(() => useOpenOrdersCount());
    // Only NEW and CONFIRMED are open; CANCELLED is excluded
    expect(result.current).toBe(2);
  });

  it('returns 0 when all orders are terminal', () => {
    useAuthMock.mockReturnValue({ api: {} });
    useQueryMock.mockReturnValue({
      data: {
        orders: [
          makeOrder('DELIVERED', 1),
          makeOrder('CANCELLED', 2),
          makeOrder('DELIVERED', 3),
        ],
      },
    });
    const { result } = renderHook(() => useOpenOrdersCount());
    expect(result.current).toBe(0);
  });

  it('handles unknown status as non-terminal (defensive)', () => {
    useAuthMock.mockReturnValue({ api: {} });
    useQueryMock.mockReturnValue({
      data: {
        orders: [
          makeOrder('UNKNOWN_STATUS', 1),
          makeOrder('NEW', 2),
        ],
      },
    });
    const { result } = renderHook(() => useOpenOrdersCount());
    // Unknown status is treated as open (only known terminal statuses are excluded)
    expect(result.current).toBe(2);
  });
});
