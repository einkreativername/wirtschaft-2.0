import { Card, CardContent } from '../../ui/card.js';
import { landingDe } from '../../../content/landing/content.js';

export function Testimonials() {
  return (
    <section className="container mx-auto px-4 py-16" data-testid="landing-testimonials">
      <h2 className="text-3xl font-bold text-center mb-10">Stimmen aus der Region</h2>
      <div className="grid md:grid-cols-3 gap-4">
        {landingDe.testimonials.map((t) => (
          <Card key={t.name}>
            <CardContent className="pt-6 space-y-4">
              <span className="material-symbols-outlined text-primary">format_quote</span>
              <p className="text-sm leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              <div>
                <p className="font-semibold text-sm">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.role}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
