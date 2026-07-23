import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { APP_NAME, APP_VERSION } from '@wirtschaft/shared';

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
    <QueryClientProvider client={queryClient}>
      <div data-testid="app-shell" className="min-h-screen flex items-center justify-center bg-surface">
        <div className="text-center p-8">
          <h1 className="text-4xl font-bold text-primary">WIRtschaft Webapp</h1>
          <p className="mt-2 text-on-surface/70">
            {APP_NAME} v{APP_VERSION} — MVP-Init
          </p>
        </div>
      </div>
    </QueryClientProvider>
  );
}
