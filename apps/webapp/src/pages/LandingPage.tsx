import { useEffect, useState } from 'react';
import { MetaTags } from '../components/seo/MetaTags.js';
import { HeroTrust } from '../components/marketing/landing/HeroTrust.js';
import { ValuePropositionGrid } from '../components/marketing/landing/ValuePropositionGrid.js';
import { TargetGroupsSplit } from '../components/marketing/landing/TargetGroupsSplit.js';
import { HowItWorks } from '../components/marketing/landing/HowItWorks.js';
import { ImpactStats } from '../components/marketing/landing/ImpactStats.js';
import { Testimonials } from '../components/marketing/landing/Testimonials.js';
import { NewsletterCTA } from '../components/marketing/landing/NewsletterCTA.js';
import { DorflifeHero } from '../components/marketing/landing/dorflife/DorflifeHero.js';
import { DorflifeProblem } from '../components/marketing/landing/dorflife/DorflifeProblem.js';
import { DorflifeLayers } from '../components/marketing/landing/dorflife/DorflifeLayers.js';
import { DorflifePrinciples } from '../components/marketing/landing/dorflife/DorflifePrinciples.js';
import { DorflifeAgents } from '../components/marketing/landing/dorflife/DorflifeAgents.js';
import { DorflifeTransition } from '../components/marketing/landing/dorflife/DorflifeTransition.js';

/**
 * Marketing Landing — brand-aware.
 *
 *   data-brand="dorflife" → Dorflife-Layout (6 Sections, Edge-Cloud-Story)
 *   sonst                  → Standard-Marketing-Layout (8 Sections)
 *
 * Footer is provided by AppShell SiteFooter.
 */
export function LandingPage() {
  const [isDorflife, setIsDorflife] = useState(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.getAttribute('data-brand') === 'dorflife';
  });

  useEffect(() => {
    function read() {
      setIsDorflife(document.documentElement.getAttribute('data-brand') === 'dorflife');
    }
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-brand'] });
    return () => obs.disconnect();
  }, []);

  if (isDorflife) {
    return (
      <div data-testid="marketing-landing" data-brand-mode="dorflife">
        <MetaTags
          title="Digital Dorflife — Das Betriebssystem für krisenfeste Regionen"
          description="Edge-Cloud, Mycelium-Orchestrierung und Bürger-Erstarkung. Eine offene Plattform für resiliente Kommunen und regionale Wertschöpfung."
        />
        <DorflifeHero />
        <DorflifeProblem />
        <DorflifeLayers />
        <DorflifePrinciples />
        <DorflifeAgents />
        <DorflifeTransition />
      </div>
    );
  }

  return (
    <div data-testid="marketing-landing" data-brand-mode="standard">
      <MetaTags />
      <HeroTrust />
      <ValuePropositionGrid />
      <TargetGroupsSplit />
      <HowItWorks />
      <ImpactStats />
      <Testimonials />
      <NewsletterCTA />
    </div>
  );
}
