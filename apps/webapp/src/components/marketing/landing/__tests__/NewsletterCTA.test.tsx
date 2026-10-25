import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NewsletterCTA } from '../NewsletterCTA';
import { API_BASE } from '@/lib/api';

describe('NewsletterCTA', () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  it('posts to the server route /api/newsletter/subscribe', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      status: 202,
      json: async () => ({ ok: true }),
    });
    render(<NewsletterCTA />);
    fireEvent.change(screen.getByTestId('newsletter-email'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.click(screen.getByTestId('newsletter-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('newsletter-success')).toBeInTheDocument();
    });
    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE}/api/newsletter/subscribe`,
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('shows an unavailable state on 404 and does not surface the status code', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ error: { code: 'NOT_FOUND', message: 'Not found' } }),
    });
    render(<NewsletterCTA />);
    fireEvent.change(screen.getByTestId('newsletter-email'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.click(screen.getByTestId('newsletter-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('newsletter-unavailable')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('newsletter-error')).not.toBeInTheDocument();
    expect(screen.queryByTestId('newsletter-form')).not.toBeInTheDocument();
    expect(screen.getByTestId('landing-newsletter').textContent).not.toMatch(/404/);
  });
});
