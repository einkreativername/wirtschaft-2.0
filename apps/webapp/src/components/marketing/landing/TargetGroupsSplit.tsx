import { Link } from 'react-router-dom';
import { Button } from '../../ui/button.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card.js';
import { landingDe } from '../../../content/landing/content.js';

export function TargetGroupsSplit() {
  return (
    <section className="bg-muted/30 py-16" data-testid="landing-target-groups">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold text-center mb-10">Für wen?</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {landingDe.targetGroups.map((g) => (
            <Card key={g.title} className="flex flex-col">
              <CardHeader>
                <span className="material-symbols-outlined text-4xl text-primary">{g.icon}</span>
                <CardTitle>{g.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <p className="text-sm text-muted-foreground flex-1 mb-4">{g.desc}</p>
                <Button asChild variant="outline" className="w-full">
                  <Link to={g.to}>{g.cta}</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
