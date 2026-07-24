import { Link } from 'react-router-dom';
import { Button } from '../../ui/button.js';
import { BetaSignupForm } from '../BetaSignupForm.js';
import { landingDe } from '../../../content/landing/content.js';

const t = landingDe.hero;

export function HeroTrust() {
  return (
    <section
      className="relative overflow-hidden bg-gradient-to-b from-primary/10 via-background to-background"
      data-testid="landing-hero"
    >
      <div className="container mx-auto px-4 py-16 md:py-24 grid lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
            <span className="material-symbols-outlined text-base">eco</span>
            {t.badge}
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">
            {t.headline}
          </h1>
          <p className="text-lg text-muted-foreground max-w-prose">{t.subheadline}</p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <a href="#beta-signup">{t.ctaPrimary}</a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#how-it-works">{t.ctaSecondary}</a>
            </Button>
            <Button size="lg" variant="ghost" asChild>
              <Link to="/discover">Karte öffnen</Link>
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <BetaSignupForm />
        </div>
      </div>

      <div className="container mx-auto px-4 pb-12">
        <p className="text-sm text-muted-foreground text-center mb-4">{t.trustBarLabel}</p>
        <div
          className="flex flex-wrap justify-center gap-6 text-sm font-medium text-muted-foreground"
          data-testid="logo-cloud"
        >
          {landingDe.trustLogos.map((name) => (
            <span
              key={name}
              className="px-4 py-2 rounded-full border bg-background/80"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
