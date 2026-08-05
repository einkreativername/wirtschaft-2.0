import { landingDe } from '../../../content/landing/content.js';

export function HowItWorks() {
  return (
    <section id="how-it-works" className="container mx-auto px-4 py-16" data-testid="landing-how">
      <h2 className="text-3xl font-bold text-center mb-10">So funktioniert&apos;s</h2>
      <ol className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
        {landingDe.howItWorks.map((s) => (
          <li key={s.step} className="text-center space-y-3">
            <div className="mx-auto h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-3xl">{s.icon}</span>
            </div>
            <p className="text-xs font-semibold text-primary-foreground uppercase tracking-wide bg-primary px-3 py-1 rounded-full inline-block">
              Schritt {s.step}
            </p>
            <h3 className="text-xl font-semibold">{s.title}</h3>
            <p className="text-sm text-muted-foreground">{s.desc}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
