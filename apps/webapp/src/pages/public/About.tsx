import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { publicContent } from '../../content/public/content.js';

const c = publicContent.about;

export function AboutPage() {
  return (
    <article data-testid="page-about">
      <section className="bg-gradient-to-b from-primary/10 to-background py-16">
        <div className="container mx-auto px-4 max-w-3xl text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">{c.title}</h1>
          <p className="text-xl text-muted-foreground">{c.hero}</p>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12 max-w-3xl space-y-6">
        <h2 className="text-2xl font-semibold">Unsere Mission</h2>
        <p className="text-muted-foreground leading-relaxed">{c.mission}</p>
        <div className="grid sm:grid-cols-3 gap-4 pt-4">
          {c.drivers.map((d) => (
            <Card key={d.title}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{d.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{d.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section id="municipal" className="bg-primary text-primary-foreground py-16" data-testid="municipal-section">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-3xl">account_balance</span>
            <h2 className="text-3xl font-bold">{c.municipal.title}</h2>
          </div>
          <p className="opacity-90 mb-8 max-w-prose">{c.municipal.intro}</p>
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {c.municipal.features.map((f) => (
              <div key={f.title}>
                <span className="material-symbols-outlined text-2xl mb-2 block">{f.icon}</span>
                <h3 className="font-semibold mb-1">{f.title}</h3>
                <p className="text-sm opacity-80">{f.desc}</p>
              </div>
            ))}
          </div>
          <Button asChild variant="secondary" size="lg">
            <a href={`mailto:${c.municipal.contact}`}>Kontakt: {c.municipal.contact}</a>
          </Button>
        </div>
      </section>

      <section className="container mx-auto px-4 py-16 max-w-3xl">
        <h2 className="text-2xl font-semibold mb-6">Team</h2>
        <div className="grid sm:grid-cols-3 gap-4" data-testid="team-grid">
          {c.team.map((m) => (
            <Card key={m.name}>
              <CardContent className="pt-6 text-center">
                <div className="mx-auto h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <span className="material-symbols-outlined">person</span>
                </div>
                <p className="font-semibold">{m.name}</p>
                <p className="text-sm text-muted-foreground">{m.role}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Button asChild variant="outline">
            <Link to="/careers">Offene Stellen</Link>
          </Button>
        </div>
      </section>
    </article>
  );
}
