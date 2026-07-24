import { HeroTrust } from '../components/marketing/landing/HeroTrust.js';
import { ValuePropositionGrid } from '../components/marketing/landing/ValuePropositionGrid.js';
import { TargetGroupsSplit } from '../components/marketing/landing/TargetGroupsSplit.js';
import { HowItWorks } from '../components/marketing/landing/HowItWorks.js';
import { ImpactStats } from '../components/marketing/landing/ImpactStats.js';
import { Testimonials } from '../components/marketing/landing/Testimonials.js';
import { NewsletterCTA } from '../components/marketing/landing/NewsletterCTA.js';

/**
 * Marketing Landing — 8 sections (Welle 6 Plan 04)
 * Footer is provided by AppShell SiteFooter.
 */
export function LandingPage() {
  return (
    <div data-testid="marketing-landing">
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
