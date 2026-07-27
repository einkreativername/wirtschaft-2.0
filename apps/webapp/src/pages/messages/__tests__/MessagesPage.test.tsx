import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { MessagesPage } from '../MessagesPage';

vi.mock('@/lib/messages', () => ({
  useThreads: vi.fn(),
  useThreadMessages: vi.fn(),
  useSendMessage: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useMarkThreadRead: vi.fn(() => ({ mutate: vi.fn() })),
  useDeleteMessage: vi.fn(() => ({ mutate: vi.fn() })),
}));

vi.mock('@/lib/auth-context', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth-context')>('@/lib/auth-context');
  return {
    ...actual,
    useAuth: () => ({
      isAuthenticated: true,
      isLoading: false,
      user: { id: 1, email: 'me@wirtschaft.local', firstName: 'Me', lastName: 'X', role: 'CONSUMER', onboarded: true },
      api: { request: vi.fn() },
      login: vi.fn(), register: vi.fn(), logout: vi.fn(), refreshUser: vi.fn(), setOnboarded: vi.fn(),
    }),
  };
});

const { useThreads, useThreadMessages } = await import('@/lib/messages');

describe('MessagesPage', () => {
  it('shows empty state when no threads', () => {
    (useThreads as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { threads: [] }, isLoading: false,
    });
    (useThreadMessages as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: undefined, isLoading: false,
    });
    render(<TestProviders initialEntries={['/messages']}><MessagesPage /></TestProviders>);
    expect(screen.getByTestId('threads-empty')).toBeInTheDocument();
  });

  it('shows thread list with unread badge', () => {
    (useThreads as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        threads: [
          {
            id: 1, userAId: 1, userBId: 2,
            lastMessageAt: new Date().toISOString(),
            lastMessagePreview: 'Hallo!',
            unreadCount: 3,
            otherUser: { id: 2, firstName: 'Anna', lastName: 'Bauer', email: 'anna@wirtschaft.local' },
          },
          {
            id: 2, userAId: 1, userBId: 3,
            lastMessageAt: new Date().toISOString(),
            lastMessagePreview: 'Wie gehts?',
            unreadCount: 0,
            otherUser: { id: 3, firstName: 'Ben', lastName: 'Müller', email: 'ben@wirtschaft.local' },
          },
        ],
      },
      isLoading: false,
    });
    (useThreadMessages as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: undefined, isLoading: false,
    });
    render(<TestProviders initialEntries={['/messages']}><MessagesPage /></TestProviders>);
    expect(screen.getByTestId('threads-list')).toBeInTheDocument();
    expect(screen.getByTestId('thread-1')).toBeInTheDocument();
    expect(screen.getByTestId('thread-2')).toBeInTheDocument();
    expect(screen.getByTestId('unread-badge-1')).toHaveTextContent('3');
    expect(screen.getByText('Anna Bauer')).toBeInTheDocument();
  });

  it('shows chat view when thread is active', () => {
    (useThreads as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        threads: [
          {
            id: 1, userAId: 1, userBId: 2,
            lastMessageAt: new Date().toISOString(),
            lastMessagePreview: 'Test',
            unreadCount: 0,
            otherUser: { id: 2, firstName: 'Anna', lastName: 'B', email: 'anna@wirtschaft.local' },
          },
        ],
      },
      isLoading: false,
    });
    (useThreadMessages as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        thread: {
          id: 1, userAId: 1, userBId: 2,
          lastMessageAt: new Date().toISOString(),
          lastMessagePreview: 'Test',
          unreadCount: 0,
          otherUser: { id: 2, firstName: 'Anna', lastName: 'B', email: 'anna@wirtschaft.local' },
        },
        messages: [
          { id: 1, threadId: 1, senderId: 1, body: 'Hi Anna!', createdAt: new Date().toISOString(), readAt: null },
          { id: 2, threadId: 1, senderId: 2, body: 'Hi zurück!', createdAt: new Date().toISOString(), readAt: null },
        ],
      },
      isLoading: false,
    });
    render(<TestProviders initialEntries={['/messages?thread=1']}><MessagesPage /></TestProviders>);
    expect(screen.getByTestId('chat-title')).toHaveTextContent('Anna B');
    expect(screen.getByTestId('chat-messages')).toBeInTheDocument();
    expect(screen.getByTestId('message-1')).toBeInTheDocument();
    expect(screen.getByTestId('message-2')).toBeInTheDocument();
    expect(screen.getByTestId('chat-input')).toBeInTheDocument();
  });

  it('shows loading skeleton when threads are loading', () => {
    (useThreads as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: undefined, isLoading: true,
    });
    (useThreadMessages as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: undefined, isLoading: false,
    });
    const { container } = render(<TestProviders initialEntries={['/messages']}><MessagesPage /></TestProviders>);
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0);
  });
});
