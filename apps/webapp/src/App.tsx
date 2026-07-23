import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './components/theme/ThemeProvider.js';
import { AppShell } from './components/layout/AppShell.js';
import { Toaster } from './components/ui/sonner.js';
import { AuthProvider } from './lib/auth-context.js';
import { AppRoutes } from './router.js';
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
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <AppShell>
              <AppRoutes />
            </AppShell>
            <Toaster />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
