import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { PushOptIn } from '../PushOptIn.js';

const mockSubscribe = vi.fn();
const mockUnsubscribe = vi.fn();
const mockGetStatus = vi.fn();
const mockToggle = vi.fn();
const mockIsSupported = vi.fn();
const mockGetPermission = vi.fn();

const mockVapidConfigured = vi.fn();

vi.mock('../../../lib/push.js', () => ({
  isPushSupported: () => mockIsSupported(),
  isVapidPublicKeyConfigured: () => mockVapidConfigured(),
  getNotificationPermission: () => mockGetPermission(),
  subscribeToPush: (...args: unknown[]) => mockSubscribe(...args),
  unsubscribeFromPush: (...args: unknown[]) => mockUnsubscribe(...args),
  getPushStatus: (...args: unknown[]) => mockGetStatus(...args),
  togglePushEnabled: (...args: unknown[]) => mockToggle(...args),
}));

const mockApi = { request: vi.fn() };
let mockUser: { id: number } | null = { id: 1 };

vi.mock('../../../lib/auth-context.js', () => ({
  useAuth: () => ({
    api: mockApi,
    user: mockUser,
  }),
}));

describe('PushOptIn', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = { id: 1 };
    mockIsSupported.mockReturnValue(true);
    mockVapidConfigured.mockReturnValue(true);
    mockGetPermission.mockReturnValue('default');
    mockGetStatus.mockResolvedValue({ count: 0, enabled: false, devices: [] });
  });

  it('renders nothing when the VAPID public key is missing', async () => {
    mockVapidConfigured.mockReturnValue(false);
    const { container } = render(<PushOptIn />);
    await waitFor(() => {
      expect(container.querySelector('[data-testid="push-opt-in"]')).toBeNull();
    });
  });

  it('renders nothing when push unsupported', async () => {
    mockIsSupported.mockReturnValue(false);
    const { container } = render(<PushOptIn />);
    await waitFor(() => {
      expect(container.querySelector('[data-testid="push-opt-in"]')).toBeNull();
    });
  });

  it('shows notifications button when supported and off', async () => {
    render(<PushOptIn />);
    const btn = await screen.findByTestId('push-opt-in');
    expect(btn).toHaveAttribute('data-state', 'off');
  });

  it('calls subscribeToPush on click when off', async () => {
    mockSubscribe.mockResolvedValue({ endpoint: 'https://example.com' });
    render(<PushOptIn />);
    const btn = await screen.findByTestId('push-opt-in');
    fireEvent.click(btn);
    await waitFor(() => {
      expect(mockSubscribe).toHaveBeenCalled();
    });
  });

  it('shows on state when status enabled', async () => {
    mockGetStatus.mockResolvedValue({ count: 1, enabled: true, devices: [{ id: 1 }] });
    render(<PushOptIn />);
    const btn = await screen.findByTestId('push-opt-in');
    await waitFor(() => {
      expect(btn).toHaveAttribute('data-state', 'on');
    });
  });
});
