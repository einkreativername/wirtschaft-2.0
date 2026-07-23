import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { APP_NAME, APP_VERSION } from '@wirtschaft/shared';
import { ThemeProvider } from './components/theme/ThemeProvider.js';
import { AppShell } from './components/layout/AppShell.js';
import { Toaster } from './components/ui/sonner.js';
import './i18n/config.js';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60, // 1 minute
      retry: 1,
    },
  },
});

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppShell>
            <div data-testid="app-content" className="container py-12">
              <h1 className="text-4xl font-bold tracking-tight">
                {APP_NAME} <span className="text-primary">v{APP_VERSION}</span>
              </h1>
              <p className="mt-2 text-muted-foreground">
                MVP-Init — Foundation live, Phase 2-6 in progress.
              </p>
            </div>
          </AppShell>
          <Toaster />
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
