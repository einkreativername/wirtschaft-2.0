import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useParams } from 'react-router-dom';
import { TestProviders } from '@/__tests__/TestProviders';
import { GroupMembers } from '../GroupMembers';

vi.mock('@/lib/groups', () => ({
  useGroupMembers: vi.fn(),
  useInviteMember: vi.fn(() => ({ mutate: vi.fn() })),
  useChangeMemberRole: vi.fn(() => ({ mutate: vi.fn() })),
  useRemoveMember: vi.fn(() => ({ mutate: vi.fn() })),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useParams: vi.fn() };
});

const { useGroupMembers } = await import('@/lib/groups');

describe('GroupMembers', () => {
  it('shows loading skeleton', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ groupId: '1' });
    (useGroupMembers as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined, isLoading: true });
    const { container } = render(<TestProviders><GroupMembers /></TestProviders>);
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0);
  });

  it('renders invite form and member list', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ groupId: '1' });
    (useGroupMembers as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        members: [
          { userId: 100, roleInGroup: 'OWNER', joinedAt: new Date().toISOString(), firstName: 'Anna', lastName: 'Müller', email: 'anna@test.local' },
          { userId: 101, roleInGroup: 'STAFF', joinedAt: new Date().toISOString(), firstName: 'Bob', lastName: 'Schmidt', email: 'bob@test.local' },
        ],
      },
      isLoading: false,
    });
    render(<TestProviders><GroupMembers /></TestProviders>);
    expect(screen.getByTestId('invite-form')).toBeInTheDocument();
    expect(screen.getByTestId('member-row-100')).toBeInTheDocument();
    expect(screen.getByTestId('member-row-101')).toBeInTheDocument();
    expect(screen.getByText('Anna Müller')).toBeInTheDocument();
    expect(screen.getByText('bob@test.local')).toBeInTheDocument();
  });

  it('shows empty-state when no members', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ groupId: '1' });
    (useGroupMembers as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { members: [] },
      isLoading: false,
    });
    render(<TestProviders><GroupMembers /></TestProviders>);
    expect(screen.getByTestId('invite-form')).toBeInTheDocument();
    expect(screen.queryByTestId('members-list')?.children.length).toBe(0);
  });
});
