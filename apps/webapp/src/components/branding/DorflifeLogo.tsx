/**
 * Dorflife Logo Suite (Welle Branding) — Pixel-Art + Edge-Cloud + Mycelium
 *
 * Inspiriert vom Brand-Mark in den PDFs:
 *  - Grüner Pixel-Checkmark (Edge-Node / Vertrauen)
 *  - Roter Pixel-Pin (Mycelium / Netzwerk)
 *  - Heart-Shape: zwei Hälften, eine Identität
 *
 * Verwendung:
 *   <DorflifeLogo size={32} />                 // Mark + Wordmark
 *   <DorflifeLogo size={32} variant="mark" />  // nur Mark (Header, Favicon)
 *   <DorflifeLogo size={32} variant="wordmark" /> // nur Wordmark
 *   <DorflifeHero />                            // großes Layout für Landing
 */
import { cn } from '@/lib/cn';

interface DorflifeLogoProps {
  size?: number;
  variant?: 'mark' | 'wordmark' | 'full';
  className?: string;
}

/**
 * DorflifeMark — Heart-Shape aus Pixel-Art.
 * Linke Hälfte: grüner Checkmark (Edge-Node).
 * Rechte Hälfte: roter Pin (Mycelium-Netzwerk).
 * Verbindungslinie zwischen beiden Hälften.
 */
function DorflifeMarkSvg({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      style={{ imageRendering: 'pixelated', display: 'block' }}
      aria-label="Digital Dorflife Mark"
      data-testid="dorflife-mark"
      className={cn('shrink-0', className)}
    >
      {/* Grüner Pixel-Checkmark (linke Hälfte = Edge-Node) */}
      <g fill="hsl(var(--primary))">
        {/* Linke Herzhälfte (Rundung oben links) */}
        <rect x="2" y="6" width="2" height="2" />
        <rect x="4" y="6" width="2" height="2" />
        <rect x="6" y="8" width="2" height="2" />
        <rect x="8" y="10" width="2" height="2" />
        <rect x="10" y="12" width="2" height="2" />
        <rect x="12" y="14" width="2" height="2" />
        <rect x="14" y="16" width="2" height="2" />
        {/* Untere Spitze */}
        <rect x="14" y="18" width="2" height="2" />
        <rect x="14" y="20" width="2" height="2" />
        <rect x="14" y="22" width="2" height="2" />
        <rect x="14" y="24" width="2" height="2" />
        {/* Check-Strich nach links unten */}
        <rect x="12" y="22" width="2" height="2" />
        <rect x="10" y="24" width="2" height="2" />
        <rect x="8" y="26" width="2" height="2" />
        <rect x="6" y="26" width="2" height="2" />
        <rect x="4" y="24" width="2" height="2" />
        <rect x="2" y="22" width="2" height="2" />
        {/* Füllung linke Hälfte */}
        <rect x="2" y="8" width="2" height="2" />
        <rect x="2" y="10" width="2" height="2" />
        <rect x="2" y="12" width="2" height="2" />
        <rect x="4" y="8" width="2" height="2" />
        <rect x="4" y="10" width="2" height="2" />
        <rect x="4" y="12" width="2" height="2" />
        <rect x="4" y="14" width="2" height="2" />
        <rect x="6" y="10" width="2" height="2" />
        <rect x="6" y="12" width="2" height="2" />
        <rect x="6" y="14" width="2" height="2" />
        <rect x="6" y="16" width="2" height="2" />
        <rect x="8" y="12" width="2" height="2" />
        <rect x="8" y="14" width="2" height="2" />
        <rect x="8" y="16" width="2" height="2" />
        <rect x="8" y="18" width="2" height="2" />
        <rect x="10" y="14" width="2" height="2" />
        <rect x="10" y="16" width="2" height="2" />
        <rect x="10" y="18" width="2" height="2" />
        <rect x="10" y="20" width="2" height="2" />
        <rect x="12" y="16" width="2" height="2" />
        <rect x="12" y="18" width="2" height="2" />
        <rect x="12" y="20" width="2" height="2" />
      </g>

      {/* Roter Pixel-Pin (rechte Hälfte = Mycelium) */}
      <g fill="hsl(var(--accent))">
        {/* Rechte Herzhälfte (Rundung oben rechts) */}
        <rect x="26" y="6" width="2" height="2" />
        <rect x="28" y="6" width="2" height="2" />
        <rect x="24" y="8" width="2" height="2" />
        <rect x="22" y="10" width="2" height="2" />
        <rect x="20" y="12" width="2" height="2" />
        <rect x="18" y="14" width="2" height="2" />
        <rect x="16" y="16" width="2" height="2" />
        <rect x="16" y="18" width="2" height="2" />
        <rect x="16" y="20" width="2" height="2" />
        <rect x="16" y="22" width="2" height="2" />
        <rect x="16" y="24" width="2" height="2" />
        {/* Füllung rechte Hälfte */}
        <rect x="28" y="8" width="2" height="2" />
        <rect x="28" y="10" width="2" height="2" />
        <rect x="28" y="12" width="2" height="2" />
        <rect x="26" y="8" width="2" height="2" />
        <rect x="26" y="10" width="2" height="2" />
        <rect x="26" y="12" width="2" height="2" />
        <rect x="26" y="14" width="2" height="2" />
        <rect x="24" y="10" width="2" height="2" />
        <rect x="24" y="12" width="2" height="2" />
        <rect x="24" y="14" width="2" height="2" />
        <rect x="24" y="16" width="2" height="2" />
        <rect x="22" y="12" width="2" height="2" />
        <rect x="22" y="14" width="2" height="2" />
        <rect x="22" y="16" width="2" height="2" />
        <rect x="22" y="18" width="2" height="2" />
        <rect x="20" y="14" width="2" height="2" />
        <rect x="20" y="16" width="2" height="2" />
        <rect x="20" y="18" width="2" height="2" />
        <rect x="20" y="20" width="2" height="2" />
        <rect x="18" y="16" width="2" height="2" />
        <rect x="18" y="18" width="2" height="2" />
        <rect x="18" y="20" width="2" height="2" />
        {/* Mycelium-Tropfen unten rechts (Pin-Spitze) */}
        <rect x="18" y="26" width="2" height="2" />
        <rect x="20" y="28" width="2" height="2" />
        <rect x="22" y="28" width="2" height="2" />
        <rect x="20" y="24" width="2" height="2" />
        <rect x="22" y="26" width="2" height="2" />
        <rect x="18" y="24" width="2" height="2" />
        <rect x="24" y="26" width="2" height="2" />
      </g>

      {/* Mycelium-Pulse Glow-Akzent (rechte obere Rundung) */}
      <g fill="hsl(var(--accent))" opacity="0.4">
        <rect x="24" y="4" width="2" height="2" />
        <rect x="26" y="4" width="2" height="2" />
        <rect x="22" y="4" width="2" height="2" />
      </g>
    </svg>
  );
}

/**
 * DorflifeWordmark — Typography-only Brand-Mark.
 * "dorf" in Primary, "life" in Accent. Tight tracking.
 */
function DorflifeWordmark({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <span
      className={cn('inline-flex items-baseline font-bold tracking-tight select-none', className)}
      style={{ fontSize: size, lineHeight: 1 }}
      data-testid="dorflife-wordmark"
    >
      <span style={{ color: 'hsl(var(--primary))' }}>dorf</span>
      <span style={{ color: 'hsl(var(--accent))' }}>life</span>
      <span
        className="ml-1 inline-block rounded-sm bg-accent"
        style={{ width: size * 0.12, height: size * 0.12 }}
        aria-hidden="true"
      />
    </span>
  );
}

/**
 * DorflifeLogo — kombinierter Brand-Mark.
 *
 *   variant="full"     → Mark + Wordmark (default)
 *   variant="mark"     → nur Mark
 *   variant="wordmark" → nur Wordmark
 */
export function DorflifeLogo({
  size = 32,
  variant = 'full',
  className,
}: DorflifeLogoProps) {
  if (variant === 'mark') {
    return <DorflifeMarkSvg size={size} className={className} />;
  }
  if (variant === 'wordmark') {
    return <DorflifeWordmark className={className} size={size} />;
  }
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <DorflifeMarkSvg size={size} />
      <DorflifeWordmark size={size * 0.7} />
    </span>
  );
}

/**
 * DorflifeMark — Public-Alias für nur das Mark (Backwards-Compat).
 */
export function DorflifeMark({ size = 32, className }: { size?: number; className?: string }) {
  return <DorflifeMarkSvg size={size} className={className} />;
}

/**
 * DorflifeHero — Großes Hero-Layout für Landing-Page.
 * Logo + Tagline + Sub-Headline + Architektur-Badges.
 */
export function DorflifeHero({ className }: { className?: string }) {
  return (
    <div
      className={cn('flex flex-col items-center gap-6 text-center', className)}
      data-testid="dorflife-hero"
    >
      <DorflifeMarkSvg size={96} className="mycelium-pulse" />
      <DorflifeWordmark size={48} />
      <p className="text-lg md:text-xl text-muted-foreground max-w-2xl font-medium">
        Das Betriebssystem für krisenfeste Regionen.
      </p>
      <p className="text-sm md:text-base text-muted-foreground max-w-3xl">
        Eine dezentrale Edge-Cloud-Architektur für lokale Wertschöpfung, Resilienz
        und digitale Souveränität. Daten bleiben im Dorf. Dienste laufen auch ohne
        globale Cloud — 48 Stunden offline.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
        {[
          { label: 'Edge-First', icon: 'dns' },
          { label: 'Myzel-Netzwerk', icon: 'hub' },
          { label: 'Souverän', icon: 'lock' },
          { label: 'Offline-Fest', icon: 'cloud_off' },
        ].map((tag) => (
          <span
            key={tag.label}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border text-xs font-medium"
          >
            <span className="material-symbols-outlined text-sm text-primary">{tag.icon}</span>
            {tag.label}
          </span>
        ))}
      </div>
    </div>
  );
}
