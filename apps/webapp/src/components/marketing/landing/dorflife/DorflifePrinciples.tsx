import { dorflifeContent } from '../../../../content/landing/dorflife-content.js';

const c = dorflifeContent.de;

/**
 * DorflifePrinciples — Vier Werte, die das Dorflife-Versprechen einlösen.
 * Krisenfest / Lokal / Dezentral / Souverän.
 */
export function DorflifePrinciples() {
  return (
    <section className="container mx-auto px-4 py-16 md:py-24" data-testid="dorflife-principles">
      <div className="max-w-3xl mx-auto text-center mb-12 space-y-3">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-semibold uppercase tracking-wider">
          <span className="material-symbols-outlined text-sm">favorite</span>
          Werte
        </span>
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight">{c.principles.title}</h2>
        <p className="text-muted-foreground">{c.principles.subhead}</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
        {c.principles.items.map((p, idx) => (
          <div
            key={p.title}
            className="p-6 rounded-xl border bg-card hover:border-primary/60 hover:shadow-sm transition-all"
            data-testid={`dorflife-principle-${idx}`}
          >
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary mb-4">
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                {p.icon}
              </span>
            </div>
            <h3 className="text-lg font-bold mb-2">{p.title}</h3>
            <p className="text-sm text-muted-foreground">{p.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
