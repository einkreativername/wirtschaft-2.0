import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AboutPage } from '../About.js';
import { CareersPage } from '../Careers.js';
import { StatusPage } from '../Status.js';
import { BlogPage } from '../Blog.js';

function wrap(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Public pages', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'ready',
          service: 'wirtschaft-server',
          version: '0.1.0',
          uptime: 10,
          checks: { postgres: 'up', redis: 'up' },
        }),
      }),
    );
  });

  it('About has municipal anchor and team', () => {
    wrap(<AboutPage />);
    expect(screen.getByTestId('page-about')).toBeInTheDocument();
    expect(screen.getByTestId('municipal-section')).toBeInTheDocument();
    expect(screen.getByTestId('team-grid')).toBeInTheDocument();
  });

  it('Careers lists jobs', () => {
    wrap(<CareersPage />);
    expect(screen.getByTestId('page-careers')).toHaveTextContent('Full-Stack Engineer');
  });

  it('Blog lists posts', () => {
    wrap(<BlogPage />);
    expect(screen.getByTestId('page-blog')).toHaveTextContent('Beta-Launch');
  });

  it('Status shows operational when checks up', async () => {
    wrap(<StatusPage />);
    expect(await screen.findByTestId('status-badge')).toHaveTextContent('Operational');
    expect(screen.getByTestId('check-postgres')).toHaveTextContent('up');
  });
});
