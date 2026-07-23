import { useTheme } from './ThemeProvider.js';
import { Button } from '../ui/button.js';
import { cn } from '../../lib/cn.js';

type Theme = 'light' | 'dark' | 'system';

/**
 * ThemeToggle — 3-State cycle: light → dark → system → light.
 * Shows current resolved theme via icon.
 */
export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const current = (theme ?? 'system') as Theme;

  function cycle() {
    const next: Theme = current === 'light' ? 'dark' : current === 'dark' ? 'system' : 'light';
    setTheme(next);
  }

  const icon = current === 'system' ? 'brightness_auto' : resolvedTheme === 'dark' ? 'dark_mode' : 'light_mode';
  const label = current === 'light' ? 'Hell' : current === 'dark' ? 'Dunkel' : 'System';

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={cycle}
      aria-label={`Theme: ${label} (Klicken zum Wechseln)`}
      title={`Theme: ${label}`}
      data-testid="theme-toggle"
    >
      <span className={cn('material-symbols-outlined', 'transition-transform duration-200')}>{icon}</span>
    </Button>
  );
}
