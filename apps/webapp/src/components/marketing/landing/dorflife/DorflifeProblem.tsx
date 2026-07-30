import { dorflifeContent } from '../../../../content/landing/dorflife-content.js';
import { cn } from '@/lib/cn';

const c = dorflifeContent.de;

/**
 * DorflifeProblem — Side-by-side: Globale Effizienz (fragil) vs. Lokale Resilienz.
 * Visualisiert das "Kreuzfahrtsyndrom" als diagnostischen Ausgangspunkt.
 */
export function DorflifeProblem() {
  return (
    <section className="container mx-auto px-4 py-16 md:py-24" data-testid="dorflife-problem">
      <div className="max-w-3xl mx-auto text-center mb-12 space-y-3">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-destructive/10 text-destructive text-xs font-semibold uppercase tracking-wider">
          <span className="material-symbols-outlined text-sm">priority_high</span>
          Systemdiagnose
        </span>
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight">{c.problem.title}</h2>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 max-w-5xl mx-auto">
        <Card
          tone="destructive"
          icon="sailing"
          heading={c.problem.left.heading}
          subhead={c.problem.left.subhead}
          quote={c.problem.left.quote}
        />
        <Card
          tone="primary"
          icon="park"
          heading={c.problem.right.heading}
          subhead={c.problem.right.subhead}
          quote={c.problem.right.quote}
        />
      </div>
    </section>
  );
}

function Card({
  tone,
  icon,
  heading,
  subhead,
  quote,
}: {
  tone: 'destructive' | 'primary';
  icon: string;
  heading: string;
  subhead: string;
  quote: string;
}) {
  const isFragile = tone === 'destructive';
  return (
    <div
      className={cn(
        'relative p-6 md:p-8 rounded-2xl border-2 space-y-4',
        isFragile
          ? 'border-destructive/40 bg-destructive/5'
          : 'border-primary/40 bg-primary/5',
      )}
      data-testid={`dorflife-problem-${tone}`}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            'material-symbols-outlined text-3xl',
            isFragile ? 'text-destructive' : 'text-primary',
          )}
          aria-hidden="true"
        >
          {icon}
        </span>
        <h3 className="text-2xl font-bold">{heading}</h3>
      </div>
      <p className="text-sm text-muted-foreground font-medium">{subhead}</p>
      <blockquote
        className={cn(
          'border-l-4 pl-4 italic text-sm',
          isFragile ? 'border-destructive/60' : 'border-primary/60',
        )}
      >
        {quote}
      </blockquote>
      <div
        className={cn(
          'absolute top-3 right-3 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider',
          isFragile ? 'bg-destructive/20 text-destructive' : 'bg-primary/20 text-primary',
        )}
      >
        {isFragile ? 'Fragil' : 'Krisenfest'}
      </div>
    </div>
  );
}
