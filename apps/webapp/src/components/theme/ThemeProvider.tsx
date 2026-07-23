import { ThemeProvider as NextThemesProvider, useTheme as useNextTheme } from 'next-themes';
import type { ReactNode } from 'react';

interface ThemeProviderProps {
  children: ReactNode;
}

/**
 * ThemeProvider — wraps the app with next-themes for Light/Dark/System switching.
 * - Persists in localStorage
 * - Detects `prefers-color-scheme` automatically
 * - FOUC-prevention via `attribute="class"` + `enableSystem`
 */
export function ThemeProvider({ children }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange={false}
    >
      {children}
    </NextThemesProvider>
  );
}

/**
 * useTheme — re-export next-themes hook with same signature.
 * Returns: { theme, setTheme, resolvedTheme, systemTheme }
 */
export { useNextTheme as useTheme };
