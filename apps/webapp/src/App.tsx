import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from './components/theme/ThemeProvider.js';
import { AppShell } from './components/layout/AppShell.js';
import { Toaster, CookieConsent, BetaBanner } from './components/ui/index.js';
import { AuthProvider } from './lib/auth-context.js';
import { AppRoutes } from './router.js';
import { ErrorBoundary } from './components/ErrorBoundary.js';
import { PlausiblePageview } from './lib/plausible.js';
import './i18n/config.js';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <BrowserRouter>
              <PlausiblePageview />
              <ErrorBoundary>
                <BetaBanner />
                <AppShell>
                  <AppRoutes />
                </AppShell>
                <Toaster />
                <CookieConsent />
              </ErrorBoundary>
            </BrowserRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
}
