import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RoleSwitcher } from '../RoleSwitcher.js';

// Mock useAuth
const mockSetActiveRole = vi.fn();
interface MockUser {
  id: number;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  role: string;
  roles: string[];
  onboarded?: boolean;
}
let mockUser: MockUser | null = null;
let mockActiveRole: string | null = null;

vi.mock('../../../lib/auth-context.js', () => ({
  useAuth: () => ({
    user: mockUser,
    activeRole: mockActiveRole,
    setActiveRole: mockSetActiveRole,
  }),
}));

beforeEach(() => {
  mockUser = null;
  mockActiveRole = null;
  mockSetActiveRole.mockClear();
});

describe('RoleSwitcher (Welle 12 #W12-10)', () => {
  it('renders nothing if user is null', () => {
    mockUser = null;
    const { container } = render(<RoleSwitcher />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing if user has only one role', () => {
    mockUser = { id: 1, email: 'a@b.c', role: 'CONSUMER', roles: ['CONSUMER'] };
    const { container } = render(<RoleSwitcher />);
    expect(container.firstChild).toBeNull();
  });

  it('renders trigger when user has multiple roles', () => {
    mockUser = {
      id: 1,
      email: 'sebi@x.de',
      role: 'ADMIN',
      roles: ['ADMIN', 'CONSUMER', 'PRODUCER', 'MUNICIPAL'],
    };
    render(<RoleSwitcher />);
    const trigger = screen.getByTestId('role-switcher-trigger');
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows primary role as active when activeRole is null', () => {
    mockUser = {
      id: 1,
      email: 'a@b.c',
      role: 'ADMIN',
      roles: ['ADMIN', 'CONSUMER'],
    };
    mockActiveRole = null;
    render(<RoleSwitcher />);
    const trigger = screen.getByTestId('role-switcher-trigger');
    expect(trigger.textContent).toContain('Admin');
  });

  it('shows activeRole label when set, not primary', () => {
    mockUser = {
      id: 1,
      email: 'a@b.c',
      role: 'ADMIN',
      roles: ['ADMIN', 'CONSUMER'],
    };
    mockActiveRole = 'CONSUMER';
    render(<RoleSwitcher />);
    const trigger = screen.getByTestId('role-switcher-trigger');
    expect(trigger.textContent).toContain('Verbraucher');
  });

  it('opens menu on click, shows all roles', () => {
    mockUser = {
      id: 1,
      email: 'a@b.c',
      role: 'ADMIN',
      roles: ['ADMIN', 'CONSUMER', 'MUNICIPAL'],
    };
    render(<RoleSwitcher />);
    const trigger = screen.getByTestId('role-switcher-trigger');

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('role-option-ADMIN')).toBeInTheDocument();
    expect(screen.getByTestId('role-option-CONSUMER')).toBeInTheDocument();
    expect(screen.getByTestId('role-option-MUNICIPAL')).toBeInTheDocument();
  });

  it('clicking role sets activeRole via setActiveRole', () => {
    mockUser = {
      id: 1,
      email: 'a@b.c',
      role: 'ADMIN',
      roles: ['ADMIN', 'CONSUMER'],
    };
    render(<RoleSwitcher />);
    fireEvent.click(screen.getByTestId('role-switcher-trigger'));
    fireEvent.click(screen.getByTestId('role-option-CONSUMER'));

    expect(mockSetActiveRole).toHaveBeenCalledWith('CONSUMER');
  });

  it('clicking primary role again clears activeRole (back to primary)', () => {
    mockUser = {
      id: 1,
      email: 'a@b.c',
      role: 'ADMIN',
      roles: ['ADMIN', 'CONSUMER'],
    };
    mockActiveRole = 'CONSUMER';
    render(<RoleSwitcher />);
    fireEvent.click(screen.getByTestId('role-switcher-trigger'));
    fireEvent.click(screen.getByTestId('role-option-ADMIN'));

    expect(mockSetActiveRole).toHaveBeenCalledWith(null);
  });
});
