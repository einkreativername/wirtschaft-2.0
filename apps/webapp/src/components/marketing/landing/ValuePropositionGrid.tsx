import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card.js';
import { landingDe } from '../../../content/landing/content.js';

export function ValuePropositionGrid() {
  return (
    <section className="container mx-auto px-4 py-16" data-testid="landing-value-props">
      <h2 className="text-3xl font-bold text-center mb-10">Warum WIRtschaft?</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {landingDe.valueProps.map((v) => (
          <Card key={v.title}>
            <CardHeader className="pb-2">
              <span className="material-symbols-outlined text-3xl text-primary">{v.icon}</span>
              <CardTitle className="text-lg">{v.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{v.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
