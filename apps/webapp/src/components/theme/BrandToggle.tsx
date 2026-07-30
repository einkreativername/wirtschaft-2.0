import { useEffect, useRef, useState } from 'react';
import { Button } from '../ui/button.js';
import { cn } from '@/lib/cn';

export type Brand = 'forest' | 'emerald' | 'dorflife';
const STORAGE_KEY = 'wirtschaft-brand';

const BRAND_META: Record<
  Brand,
  { label: string; description: string; swatch: [string, string]; }
> = {
  forest: {
    label: 'Forest',
    description: 'Klassisch, regional, vertrauenswürdig',
    swatch: ['#347356', '#9ca89c'],
  },
  emerald: {
    label: 'Emerald',
    description: 'Modern, energetisch, urban',
    swatch: ['#059669', '#a7f3d0'],
  },
  dorflife: {
    label: 'Digital Dorflife',
    description: 'Edge-Cloud + Myzel — krisenfest',
    swatch: ['#2D6A4F', '#E76F51'],
  },
};

const BRAND_ORDER: Brand[] = ['forest', 'emerald', 'dorflife'];

/**
 * BrandToggle — Dropdown für 3 Brand-Presets.
 * Wechselt die Primary-Color + Brand-spezifische CSS-Vars via `data-brand` auf <html>.
 * Persists in localStorage. Kein Reload nötig.
 */
export function BrandToggle() {
  const [brand, setBrand] = useState<Brand>(() => {
    if (typeof window === 'undefined') return 'forest';
    const stored = localStorage.getItem(STORAGE_KEY) as Brand | null;
    return stored && BRAND_ORDER.includes(stored) ? stored : 'forest';
  });
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-brand', brand);
    localStorage.setItem(STORAGE_KEY, brand);
  }, [brand]);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const meta = BRAND_META[brand];

  return (
    <div className="relative" ref={ref} data-testid="brand-toggle-wrapper">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Brand: ${meta.label} (Klicken zum Wechseln)`}
        aria-expanded={open}
        aria-haspopup="menu"
        title={`Brand: ${meta.label}`}
        data-testid="brand-toggle"
      >
        <span
          className="block h-5 w-5 rounded-full border-2 border-background shadow-sm transition-transform"
          style={{
            background: `linear-gradient(135deg, ${meta.swatch[0]} 0%, ${meta.swatch[0]} 50%, ${meta.swatch[1]} 50%, ${meta.swatch[1]} 100%)`,
          }}
          aria-hidden="true"
        />
      </Button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-64 rounded-lg border bg-card shadow-lg z-50 p-1.5"
          data-testid="brand-menu"
        >
          <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Brand wählen
          </div>
          {BRAND_ORDER.map((b) => {
            const m = BRAND_META[b];
            const active = b === brand;
            return (
              <button
                key={b}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setBrand(b);
                  setOpen(false);
                }}
                className={cn(
                  'w-full flex items-center gap-3 px-2.5 py-2 rounded-md text-left text-sm transition-colors',
                  active
                    ? 'bg-primary/10 text-foreground'
                    : 'hover:bg-muted text-foreground/80',
                )}
                data-testid={`brand-option-${b}`}
              >
                <span
                  className="block h-6 w-6 rounded-full border-2 border-border shadow-sm shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${m.swatch[0]} 0%, ${m.swatch[0]} 50%, ${m.swatch[1]} 50%, ${m.swatch[1]} 100%)`,
                  }}
                  aria-hidden="true"
                />
                <span className="flex-1 min-w-0">
                  <span className="block font-medium leading-tight">{m.label}</span>
                  <span className="block text-xs text-muted-foreground leading-tight mt-0.5">
                    {m.description}
                  </span>
                </span>
                {active && (
                  <span
                    className="material-symbols-outlined text-primary text-base shrink-0"
                    aria-hidden="true"
                  >
                    check
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
