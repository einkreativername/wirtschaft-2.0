import { landingDe } from '../../../content/landing/content.js';

export function ImpactStats() {
  return (
    <section className="bg-primary text-primary-foreground py-16" data-testid="landing-impact">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold text-center mb-10">Wirkung</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {landingDe.impact.map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-3xl md:text-4xl font-bold">{s.value}</p>
              <p className="text-sm opacity-90 mt-2">{s.label}</p>
            </div>
          ))}
        </div>
        <p className="text-center text-xs opacity-70 mt-8">{landingDe.impactNote}</p>
      </div>
    </section>
  );
}
