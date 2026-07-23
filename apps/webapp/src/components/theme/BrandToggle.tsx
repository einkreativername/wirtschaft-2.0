import { useEffect, useState } from 'react';
import { Button } from '../ui/button.js';

type Brand = 'forest' | 'emerald';
const STORAGE_KEY = 'wirtschaft-brand';

/**
 * BrandToggle — switches Primary-Color via `data-brand` attribute on <html>.
 * Persists in localStorage. No reload needed (CSS-Vars re-evaluate).
 */
export function BrandToggle() {
  const [brand, setBrand] = useState<Brand>(() => {
    if (typeof window === 'undefined') return 'forest';
    return (localStorage.getItem(STORAGE_KEY) as Brand) ?? 'forest';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-brand', brand);
    localStorage.setItem(STORAGE_KEY, brand);
  }, [brand]);

  function toggle() {
    setBrand((b) => (b === 'forest' ? 'emerald' : 'forest'));
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={`Brand: ${brand === 'forest' ? 'Forest Green' : 'Emerald'} (Klicken zum Wechseln)`}
      title={`Brand: ${brand === 'forest' ? 'Forest Green' : 'Emerald'}`}
      data-testid="brand-toggle"
    >
      <span className="material-symbols-outlined text-primary transition-transform duration-200">
        palette
      </span>
    </Button>
  );
}
