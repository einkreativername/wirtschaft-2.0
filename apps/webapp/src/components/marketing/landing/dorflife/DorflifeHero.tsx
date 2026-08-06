import { Button } from '../../../ui/button.js';
import { DorflifeLogo } from '../../../branding/DorflifeLogo.js';
import { dorflifeContent } from '../../../../content/landing/dorflife-content.js';
import { Link } from 'react-router-dom';

const c = dorflifeContent.de;

/**
 * DorflifeHero — Großes Hero für die Dorflife-Brand-Version der Landing-Page.
 * Pixel-Grid-Background + DorflifeLogo + Tagline + Architektur-Badges + CTAs.
 */
export function DorflifeHero() {
  return (
    <section
      className="relative overflow-hidden pixel-grid"
      data-testid="dorflife-landing-hero"
    >
      {/* Hintergrund-Akzente: forest-green oben links, coral-red unten rechts */}
      <div
        className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full opacity-25 blur-3xl"
        style={{ background: 'hsl(var(--primary))' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full opacity-25 blur-3xl"
        style={{ background: 'hsl(var(--accent))' }}
        aria-hidden="true"
      />

      <div className="container relative mx-auto px-4 py-16 md:py-24 lg:py-32">
        <div className="mx-auto max-w-5xl text-center space-y-8">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider"
            data-testid="dorflife-badge"
          >
            <span
              className="inline-block h-2 w-2 rounded-full bg-primary mycelium-pulse"
              aria-hidden="true"
            />
            {c.badge}
          </div>

          <div className="flex justify-center">
            <DorflifeLogo size={80} />
          </div>

          <h1
            className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tight"
            data-testid="dorflife-headline"
          >
            {c.headline}
          </h1>

          <p
            className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto"
            data-testid="dorflife-subheadline"
          >
            {c.subheadline}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button size="lg" asChild className="edge-server-glow">
              <a href="#dorflife-cta">{c.cta.primary}</a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#dorflife-layers">{c.layers.title}</a>
            </Button>
            <Button size="lg" variant="ghost" asChild data-testid="dorflife-live-status-cta">
              <Link to="/dorflife/regions">Live-Status ansehen →</Link>
            </Button>
          </div>

          {/* Architektur-Badges */}
          <div
            className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-12 max-w-3xl mx-auto"
            data-testid="dorflife-architecture-badges"
          >
            {[
              { label: 'M-CUX', desc: 'Voice-First', icon: 'graphic_eq' },
              { label: 'KFL', desc: 'Context-Flow', icon: 'account_tree' },
              { label: 'Myzel', desc: 'Edge-Nodes', icon: 'hub' },
              { label: 'OpenClaw', desc: 'Multi-Agent', icon: 'smart_toy' },
            ].map((b) => (
              <div
                key={b.label}
                className="flex flex-col items-center gap-1 p-4 rounded-lg border bg-card/60 backdrop-blur-sm"
              >
                <span className="material-symbols-outlined text-2xl text-primary">{b.icon}</span>
                <span className="font-bold text-sm">{b.label}</span>
                <span className="text-xs text-muted-foreground">{b.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Trennlinie: Pixel-Art-Wellenlinie unten */}
      <div
        className="absolute bottom-0 left-0 right-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, hsl(var(--primary)) 20%, hsl(var(--accent)) 80%, transparent 100%)',
        }}
        aria-hidden="true"
      />
    </section>
  );
}
