import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../lib/auth-context.js';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../components/theme/ThemeProvider.js';

/**
 * TestProviders — wraps children with all required Providers for testing.
 *
 * @param initialEntries Optional MemoryRouter entries (e.g. ['/search?q=Apfel'])
 */
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

export function TestProviders({
  children,
  initialEntries,
}: {
  children: ReactNode;
  initialEntries?: Array<string>;
}) {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={initialEntries}>
          <AuthProvider>{children}</AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
