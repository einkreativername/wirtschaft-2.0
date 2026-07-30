import { dorflifeContent } from '../../../../content/landing/dorflife-content.js';
import { BetaSignupForm } from '../../BetaSignupForm.js';
import { cn } from '@/lib/cn';

const c = dorflifeContent.de;

/**
 * DorflifeTransition — Visualisiert den methodischen Pivot V1 → V2.
 * 100% Transferierbarkeit der Basis-DNA.
 *
 * Plus: Dorflife-spezifische Beta-Signup-Card.
 */
export function DorflifeTransition() {
  return (
    <section
      id="dorflife-cta"
      className="container mx-auto px-4 py-16 md:py-24"
      data-testid="dorflife-transition"
    >
      <div className="max-w-3xl mx-auto text-center mb-12 space-y-3">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
          <span className="material-symbols-outlined text-sm">compare_arrows</span>
          Methodischer Pivot
        </span>
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
          {c.transition.title}
        </h2>
        <p className="text-muted-foreground">
          Architektur bleibt, Use-Case wechselt. Die Basis-DNA der Plattform
          transferiert 1:1 — vom Food-Markt zur kommunalen Infrastruktur.
        </p>
      </div>

      <div className="grid lg:grid-cols-[1fr_auto_1fr] gap-6 items-stretch max-w-5xl mx-auto">
        <Pillar
          tone="muted"
          label={c.transition.v1.label}
          bullets={c.transition.v1.bullets}
          icon="shopping_basket"
        />
        <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
          <span className="material-symbols-outlined text-4xl text-primary" aria-hidden="true">
            arrow_forward
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider">100% DNA</span>
        </div>
        <Pillar
          tone="primary"
          label={c.transition.v2.label}
          bullets={c.transition.v2.bullets}
          icon="account_balance"
        />
      </div>

      {/* Dorflife-Beta-Signup */}
      <div className="mt-16 max-w-2xl mx-auto">
        <div className="pixel-edges-corners p-6 md:p-8 bg-card space-y-6">
          <div className="text-center space-y-2">
            <h3 className="text-2xl font-bold">{c.cta.title}</h3>
            <p className="text-muted-foreground">{c.cta.subhead}</p>
          </div>
          <BetaSignupForm />
        </div>
      </div>
    </section>
  );
}

function Pillar({
  tone,
  label,
  bullets,
  icon,
}: {
  tone: 'muted' | 'primary';
  label: string;
  bullets: readonly string[];
  icon: string;
}) {
  return (
    <div
      className={cn(
        'p-6 rounded-2xl border-2',
        tone === 'primary'
          ? 'border-primary/50 bg-primary/5'
          : 'border-border bg-muted/30',
      )}
    >
      <div className="flex items-center gap-3 mb-4">
        <div
          className={cn(
            'w-12 h-12 rounded-lg flex items-center justify-center',
            tone === 'primary' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
          )}
        >
          <span className="material-symbols-outlined text-2xl" aria-hidden="true">
            {icon}
          </span>
        </div>
        <h3 className={cn('text-xl font-bold', tone === 'primary' ? 'text-primary' : 'text-foreground')}>
          {label}
        </h3>
      </div>
      <ul className="space-y-2">
        {bullets.map((b) => (
          <li key={b} className="flex items-start gap-2 text-sm">
            <span
              className={cn(
                'mt-1 shrink-0 w-1.5 h-1.5 rounded-full',
                tone === 'primary' ? 'bg-primary' : 'bg-muted-foreground',
              )}
              aria-hidden="true"
            />
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
