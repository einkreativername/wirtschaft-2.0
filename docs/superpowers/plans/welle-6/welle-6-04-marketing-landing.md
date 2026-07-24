# Welle 6 Plan 04: Marketing-Landing (8 Sections) + Beta-Signup-Form

> **Status:** ✅ DONE (2026-07-24) | **Repo:** wirtschaft-webapp | **Aufwand:** 2 + 1.5 Tage
> **Spec:** `docs/superpowers/specs/welle-6/README.md`
> **Quelle:** dev.digital-dorf.de-Evaluation — Landing von 4 auf 8 Sections erweitert (Hero+Trust, ValueProp, TargetGroups-Municipal, HowItWorks, Impact, Testimonials, Newsletter, Footer-6-Spalten)
> **Wireframes-Reference:** `docs/design/Wirtschaft-Wireframes.dc.html` (Tab "Landing")

## Goal

**EINE** öffentliche Landing-Page mit **8 Sections** (KEINE 4 Varianten wie 1.0), Municipal-Gruppe prominent in TargetGroups-Split, Footer-6-Spalten mit Public-Pages-Links, Newsletter-Form, Beta-Signup als Conversion-Anker.

## Architecture

```
src/pages/marketing/
├── Landing.tsx                # Komposition der 8 Sections
src/components/marketing/landing/
├── HeroTrust.tsx              # Section 1
├── ValuePropositionGrid.tsx   # Section 2
├── TargetGroupsSplit.tsx      # Section 3 (Consumer/Producer/MUNICIPAL)
├── HowItWorks.tsx             # Section 4
├── ImpactStats.tsx            # Section 5
├── Testimonials.tsx           # Section 6
├── NewsletterCTA.tsx          # Section 7
├── Footer6Column.tsx          # Section 8
src/components/marketing/
├── BetaSignupForm.tsx         # Form-Component (im Hero, scroll-anchor)
├── LogoCloud.tsx              # Trust-Badges für Hero
src/content/landing/           # i18n-Content (de + en)
├── hero.json
├── value-props.json
├── target-groups.json         # 3 Gruppen inkl. Municipal
├── how-it-works.json
├── impact.json
├── testimonials.json
├── footer.json
```

## Section-Übersicht (8 Sections)

| # | Section | Inhalt | Optionale B2B-Häkchen |
|---|---------|--------|------------------------|
| 1 | **Hero + Trust** | Headline, Sub-Headline, 2 CTAs, Hero-Image, LogoCloud (Vertrauens-Siegel) | — |
| 2 | **ValuePropositionGrid** | 6 USP-Karten (Lokal, Direkt, Frisch, Transparent, Gemeinschaft, Nachhaltig) | je Karte Icon + Kurztext |
| 3 | **TargetGroupsSplit** | 3 Spalten: Consumer / Producer / **MUNICIPAL** | Municipal mit Region-Stats-CTA |
| 4 | **HowItWorks** | 3 Schritte (Finden → Bestellen → Abholen) + Visualisierung | — |
| 5 | **ImpactStats** | 4 Big-Number-Kacheln (gerettete kg Lebensmittel, CO₂, € an Erzeuger, Partner-Standorte) | — |
| 6 | **Testimonials** | 3-6 Zitate (Producer, Consumer, Municipal) | Carousel auf Mobile |
| 7 | **NewsletterCTA** | Email-Input + Datenschutz-Hinweis + Submit | Erfolgs-Toast |
| 8 | **Footer 6-Spalten** | Brand, Produkt, Unternehmen, Ressourcen, Legal, Kontakt | Public-Pages-Links |

---

## Task 1: Hero + Trust (Section 1)

**Files:**
- Create: `src/components/marketing/landing/HeroTrust.tsx`
- Create: `src/components/marketing/LogoCloud.tsx`
- Create: `src/content/landing/hero.json`

**HeroTrust.tsx (Skizze):**
```typescript
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';
import { BetaSignupForm } from '../BetaSignupForm';
import { LogoCloud } from '../LogoCloud';
import { useTranslation } from 'react-i18next';

export function HeroTrust() {
  const { t } = useTranslation('landing/hero');

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-primary-container to-surface">
      <div className="container mx-auto px-4 py-16 md:py-24 grid md:grid-cols-2 gap-8 items-center">
        {/* Left: Text + CTAs */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
            <Icon name="eco" size={16} filled />
            {t('badge')}
          </div>
          <h1 className="text-4xl md:text-6xl font-brand font-bold text-on-surface">
            {t('headline')}
          </h1>
          <p className="text-lg md:text-xl text-on-surface/80 max-w-prose">
            {t('subheadline')}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <a href="#beta-signup">
                <Icon name="science" size={20} className="mr-2" />
                {t('ctaPrimary')}
              </a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#how-it-works">
                <Icon name="play_arrow" size={20} className="mr-2" />
                {t('ctaSecondary')}
              </a>
            </Button>
          </div>
        </div>

        {/* Right: Hero-Image (vite-imagetools-optimized) */}
        <div className="relative aspect-[4/3] md:aspect-square rounded-2xl overflow-hidden">
          <picture>
            <source srcSet="/images/hero-bauernhof.avif" type="image/avif" />
            <source srcSet="/images/hero-bauernhof.webp" type="image/webp" />
            <img
              src="/images/hero-bauernhof.jpg"
              alt="Lokaler Bauernhof mit frischem Gemüse"
              className="object-cover w-full h-full"
              loading="eager"
              fetchpriority="high"
            />
          </picture>
        </div>
      </div>

      {/* Trust-Bar: LogoCloud unter Hero */}
      <div className="container mx-auto px-4 pb-12">
        <p className="text-sm text-on-surface/60 text-center mb-4">
          {t('trustBarLabel')}
        </p>
        <LogoCloud />
      </div>
    </section>
  );
}
```

**hero.json (i18n-Content):**
```json
{
  "de": {
    "badge": "Beta-Phase 2026",
    "headline": "Regionale Produkte. Direkt vom Erzeuger.",
    "subheadline": "WIRtschaft verbindet lokale Produzenten mit Verbrauchern und Kommunen im Umkreis von 50 km. Frisch, transparent, fair.",
    "ctaPrimary": "Beta testen",
    "ctaSecondary": "So funktioniert's",
    "trustBarLabel": "Unterstützt von"
  },
  "en": {
    "badge": "Beta Phase 2026",
    "headline": "Regional products. Direct from the producer.",
    "subheadline": "WIRtschaft connects local producers with consumers and municipalities within 50 km. Fresh, transparent, fair.",
    "ctaPrimary": "Join Beta",
    "ctaSecondary": "How it works",
    "trustBarLabel": "Supported by"
  }
}
```

**LogoCloud.tsx:**
```typescript
import { Icon } from '@/components/icons/Icon';

const partners = [
  { name: 'Bundesprogramm Ländliche Entwicklung', icon: 'park' },
  { name: 'Landwirtschaftskammer', icon: 'agriculture' },
  { name: 'Verbraucherzentrale', icon: 'verified' },
  { name: 'Gemeinde-Bündnis', icon: 'location_on' },
];

export function LogoCloud() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-6 md:gap-12 opacity-70">
      {partners.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-on-surface/60">
          <Icon name={p.icon as any} size={24} />
          <span className="text-sm font-medium">{p.name}</span>
        </div>
      ))}
    </div>
  );
}
```

**Tests:**
- Hero rendert mit Headline, Sub-Headline, 2 CTAs
- CTAs haben korrekte href-anchors
- Hero-Image nutzt `<picture>` mit AVIF+WebP+jpg
- LogoCloud rendert alle Partner
- Beta-CTA scrollt zu #beta-signup

---

## Task 2: ValuePropositionGrid (Section 2)

**Files:**
- Create: `src/components/marketing/landing/ValuePropositionGrid.tsx`
- Create: `src/content/landing/value-props.json`

**ValuePropositionGrid.tsx (Skizze):**
```typescript
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';

const valueProps = [
  { icon: 'location_on', key: 'local' },
  { icon: 'handshake', key: 'direct' },
  { icon: 'eco', key: 'fresh' },
  { icon: 'visibility', key: 'transparent' },
  { icon: 'group', key: 'community' },
  { icon: 'park', key: 'sustainable' },
];

export function ValuePropositionGrid() {
  const { t } = useTranslation('landing/value-props');

  return (
    <section className="py-16 md:py-24 bg-surface">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl md:text-4xl font-brand font-bold text-on-surface">
            {t('title')}
          </h2>
          <p className="text-lg text-on-surface/70 mt-3">
            {t('subtitle')}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {valueProps.map((vp) => (
            <Card key={vp.key} className="border-2 hover:border-primary/30 transition-colors">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-primary-container text-primary flex items-center justify-center mb-3">
                  <Icon name={vp.icon as any} size={28} filled />
                </div>
                <CardTitle>{t(`${vp.key}.title`)}</CardTitle>
                <CardDescription>{t(`${vp.key}.description`)}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
```

**value-props.json (6 USPs):**
```json
{
  "de": {
    "title": "Warum WIRtschaft?",
    "subtitle": "Sechs Gründe, warum regionaler Konsum die bessere Wahl ist.",
    "local": {
      "title": "Lokal einkaufen",
      "description": "Alle Produkte aus deinem 50-km-Umkreis. Weniger Transport, mehr Frische."
    },
    "direct": {
      "title": "Direkt vom Erzeuger",
      "description": "Keine Zwischenhändler. Du weißt, wo dein Essen herkommt und wer es anbaut."
    },
    "fresh": {
      "title": "Frische garantiert",
      "description": "Kurze Lieferketten, schnelle Abholung. So schmeckt's, wie's schmecken soll."
    },
    "transparent": {
      "title": "Vollständig transparent",
      "description": "Sieh Anbauweise, Standort und Profil jedes Erzeugers. Keine versteckten Zutaten."
    },
    "community": {
      "title": "Gemeinschaft stärken",
      "description": "Lokale Wirtschaftskreisläufe statt globaler Abhängigkeit. Geld bleibt in der Region."
    },
    "sustainable": {
      "title": "Nachhaltig konsumieren",
      "description": "Weniger Verpackung, keine langen Transporte. Besser für Klima und Umwelt."
    }
  },
  "en": {
    "title": "Why WIRtschaft?",
    "subtitle": "Six reasons why regional consumption is the better choice.",
    "local": { "title": "Shop locally", "description": "..." },
    "direct": { "title": "Direct from the producer", "description": "..." },
    "fresh": { "title": "Freshness guaranteed", "description": "..." },
    "transparent": { "title": "Fully transparent", "description": "..." },
    "community": { "title": "Strengthen community", "description": "..." },
    "sustainable": { "title": "Consume sustainably", "description": "..." }
  }
}
```

**Tests:**
- Rendert 6 ValueProps in einem Grid
- Jede Karte hat Icon + Title + Description
- i18n-Switches (de/en) funktionieren
- Responsive: 1-col (mobile) → 2-col (sm) → 3-col (lg)

---

## Task 3: TargetGroupsSplit — Consumer / Producer / MUNICIPAL (Section 3)

**Files:**
- Create: `src/components/marketing/landing/TargetGroupsSplit.tsx`
- Create: `src/content/landing/target-groups.json`

**TargetGroupsSplit.tsx (Skizze):**
```typescript
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';

export function TargetGroupsSplit() {
  const { t } = useTranslation('landing/target-groups');

  return (
    <section className="py-16 md:py-24 bg-surface-variant/30">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl md:text-4xl font-brand font-bold text-on-surface">
            {t('title')}
          </h2>
          <p className="text-lg text-on-surface/70 mt-3">
            {t('subtitle')}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Consumer */}
          <Card className="flex flex-col">
            <CardHeader className="flex-1">
              <div className="w-12 h-12 rounded-lg bg-primary-container text-primary flex items-center justify-center mb-3">
                <Icon name="shopping_cart" size={28} />
              </div>
              <CardTitle>{t('consumer.title')}</CardTitle>
              <CardDescription>{t('consumer.description')}</CardDescription>
              <ul className="mt-4 space-y-2 text-sm text-on-surface/70">
                {t('consumer.benefits', { returnObjects: true }).map((b: string) => (
                  <li key={b} className="flex items-start gap-2">
                    <Icon name="check" size={16} className="text-primary mt-0.5 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </CardHeader>
            <Button asChild className="w-full">
              <a href="#beta-signup">{t('consumer.cta')}</a>
            </Button>
          </Card>

          {/* Producer */}
          <Card className="flex flex-col">
            <CardHeader className="flex-1">
              <div className="w-12 h-12 rounded-lg bg-primary-container text-primary flex items-center justify-center mb-3">
                <Icon name="agriculture" size={28} />
              </div>
              <CardTitle>{t('producer.title')}</CardTitle>
              <CardDescription>{t('producer.description')}</CardDescription>
              <ul className="mt-4 space-y-2 text-sm text-on-surface/70">
                {t('producer.benefits', { returnObjects: true }).map((b: string) => (
                  <li key={b} className="flex items-start gap-2">
                    <Icon name="check" size={16} className="text-primary mt-0.5 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </CardHeader>
            <Button asChild className="w-full">
              <a href="#beta-signup">{t('producer.cta')}</a>
            </Button>
          </Card>

          {/* MUNICIPAL — hervorgehoben mit Prime-Background */}
          <Card className="flex flex-col border-2 border-primary bg-primary-container relative overflow-hidden">
            <div className="absolute top-3 right-3">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-primary text-primary-fg text-xs font-bold">
                <Icon name="business" size={14} />
                {t('municipal.badge')}
              </span>
            </div>
            <CardHeader className="flex-1">
              <div className="w-12 h-12 rounded-lg bg-primary text-primary-fg flex items-center justify-center mb-3">
                <Icon name="account_balance" size={28} />
              </div>
              <CardTitle className="text-on-primary-container">{t('municipal.title')}</CardTitle>
              <CardDescription className="text-on-primary-container/80">
                {t('municipal.description')}
              </CardDescription>
              <ul className="mt-4 space-y-2 text-sm text-on-primary-container/90">
                {t('municipal.benefits', { returnObjects: true }).map((b: string) => (
                  <li key={b} className="flex items-start gap-2">
                    <Icon name="check" size={16} className="mt-0.5 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </CardHeader>
            <Button asChild className="w-full bg-primary text-primary-fg hover:bg-primary/90">
              <a href="/about#municipal">
                <Icon name="mail" size={16} className="mr-2" />
                {t('municipal.cta')}
              </a>
            </Button>
          </Card>
        </div>
      </div>
    </section>
  );
}
```

**target-groups.json (3 Gruppen — Municipal mit Region-Stats-Hook):**
```json
{
  "de": {
    "title": "Für wen ist WIRtschaft?",
    "subtitle": "Drei Zielgruppen, ein gemeinsames Ziel: eine starke regionale Wirtschaft.",
    "consumer": {
      "title": "Verbraucher",
      "description": "Frische, lokale Produkte direkt aus deiner Region.",
      "benefits": [
        "Produkte im 50-km-Umkreis finden",
        "Multi-Producer-Warenkorb (eine Bestellung, mehrere Erzeuger)",
        "Transparente Profile: Anbauweise, Standort, Saison"
      ],
      "cta": "Als Verbraucher anmelden"
    },
    "producer": {
      "title": "Erzeuger",
      "description": "Erreiche neue Kunden ohne Zwischenhändler.",
      "benefits": [
        "Eigener Producer-Shop mit Verifikation",
        "Flexible Angebote (Saison, Überschuss, Abo)",
        "Faire Auszahlung, transparente Provision"
      ],
      "cta": "Als Erzeuger anmelden"
    },
    "municipal": {
      "badge": "NEU",
      "title": "Kommunen & Regionen",
      "description": "Stärke deine Region als Wirtschaftsstandort.",
      "benefits": [
        "Dashboard: Regional-Stats (Erzeuger, Umsatz, CO₂-Einsparung)",
        "Verify-Queue für lokale Erzeuger-Verifikation",
        "Civic-Reports für politische Entscheidungsträger"
      ],
      "cta": "Kontakt für Kommunen"
    }
  },
  "en": {
    "title": "Who is WIRtschaft for?",
    "subtitle": "Three target groups, one common goal: a strong regional economy.",
    "consumer": { "title": "Consumers", "description": "...", "benefits": [...], "cta": "Sign up as consumer" },
    "producer": { "title": "Producers", "description": "...", "benefits": [...], "cta": "Sign up as producer" },
    "municipal": { "badge": "NEW", "title": "Municipalities & Regions", "description": "...", "benefits": [...], "cta": "Contact for municipalities" }
  }
}
```

**Tests:**
- 3 Spalten: Consumer, Producer, Municipal
- Municipal hat `border-2 border-primary` und Badge
- Municipal CTA linkt auf `/about#municipal` (nicht #beta-signup)
- Benefits-Listen rendern mit Check-Icons
- i18n-Switches (de/en) funktionieren

---

## Task 4: HowItWorks (Section 4)

**Files:**
- Create: `src/components/marketing/landing/HowItWorks.tsx`
- Create: `src/content/landing/how-it-works.json`

**HowItWorks.tsx (Skizze):**
```typescript
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';

const steps = [
  { icon: 'search', key: 'discover' },
  { icon: 'shopping_basket', key: 'order' },
  { icon: 'storefront', key: 'pickup' },
];

export function HowItWorks() {
  const { t } = useTranslation('landing/how-it-works');

  return (
    <section id="how-it-works" className="py-16 md:py-24 bg-surface scroll-mt-16">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl md:text-4xl font-brand font-bold text-on-surface">
            {t('title')}
          </h2>
          <p className="text-lg text-on-surface/70 mt-3">
            {t('subtitle')}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 relative">
          {/* Connector-Line (nur md+) */}
          <div className="hidden md:block absolute top-12 left-1/6 right-1/6 h-0.5 bg-primary/20" />

          {steps.map((step, idx) => (
            <div key={step.key} className="text-center relative">
              <div className="w-24 h-24 mx-auto rounded-full bg-primary-container text-primary flex items-center justify-center mb-4 relative z-10">
                <Icon name={step.icon as any} size={48} />
              </div>
              <div className="inline-block px-3 py-1 rounded-full bg-primary text-primary-fg text-sm font-bold mb-3">
                {t('step', { n: idx + 1 })}
              </div>
              <h3 className="text-xl font-semibold text-on-surface mb-2">
                {t(`${step.key}.title`)}
              </h3>
              <p className="text-on-surface/70 max-w-xs mx-auto">
                {t(`${step.key}.description`)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

**how-it-works.json:**
```json
{
  "de": {
    "title": "So einfach geht's",
    "subtitle": "In drei Schritten vom Wunsch zur Abholung.",
    "step": "Schritt {{n}}",
    "discover": {
      "title": "Finden",
      "description": "Stöbere in Produkten aus deinem 50-km-Umkreis. Filtere nach Kategorie, Anbauweise oder Saison."
    },
    "order": {
      "title": "Bestellen",
      "description": "Lege Produkte von mehreren Erzeugern in einen Warenkorb. Bezahle sicher mit Stripe."
    },
    "pickup": {
      "title": "Abholen",
      "description": "Hole deine Bestellung am gewählten Abholstandort zum vereinbarten Zeitfenster ab."
    }
  },
  "en": {
    "title": "How it works",
    "subtitle": "From wish to pickup in three steps.",
    "step": "Step {{n}}",
    "discover": { "title": "Discover", "description": "..." },
    "order": { "title": "Order", "description": "..." },
    "pickup": { "title": "Pick up", "description": "..." }
  }
}
```

**Tests:**
- 3 Schritte rendern in Grid
- Schritt-Nummer korrekt (1/2/3)
- Anchor `#how-it-works` ist scrollbar
- Connector-Line nur auf md+

---

## Task 5: ImpactStats (Section 5)

**Files:**
- Create: `src/components/marketing/landing/ImpactStats.tsx`
- Create: `src/content/landing/impact.json`

**ImpactStats.tsx (Skizze):**
```typescript
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';

const stats = [
  { icon: 'eco', key: 'food', suffix: 'kg' },
  { icon: 'park', key: 'co2', suffix: 'kg' },
  { icon: 'euro', key: 'revenue', prefix: '€' },
  { icon: 'storefront', key: 'locations' },
];

export function ImpactStats() {
  const { t } = useTranslation('landing/impact');

  return (
    <section className="py-16 md:py-24 bg-primary text-primary-fg">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl md:text-4xl font-brand font-bold">
            {t('title')}
          </h2>
          <p className="text-lg opacity-90 mt-3">
            {t('subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((s) => (
            <div key={s.key} className="text-center">
              <Icon name={s.icon as any} size={48} className="mx-auto mb-3 opacity-80" />
              <div className="text-4xl md:text-5xl font-bold font-brand">
                {s.prefix ?? ''}{t(`${s.key}.value`)}{s.suffix ?? ''}
              </div>
              <div className="text-sm md:text-base opacity-90 mt-2">
                {t(`${s.key}.label`)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

**impact.json (4 Big-Number-Kacheln):**
```json
{
  "de": {
    "title": "Unsere Wirkung",
    "subtitle": "Was WIRtschaft in der Region bewegt (Beta-Phase-Werte).",
    "food": { "value": "1.200+", "label": "Gerettete kg Lebensmittel" },
    "co2": { "value": "850+", "label": "kg CO₂ eingespart" },
    "revenue": { "value": "48.000+", "label": "€ direkt an Erzeuger" },
    "locations": { "value": "12", "label": "Partner-Standorte" }
  },
  "en": {
    "title": "Our impact",
    "subtitle": "What WIRtschaft moves in the region (beta-phase figures).",
    "food": { "value": "1,200+", "label": "kg food saved" },
    "co2": { "value": "850+", "label": "kg CO₂ saved" },
    "revenue": { "value": "48,000+", "label": "€ direct to producers" },
    "locations": { "value": "12", "label": "Partner locations" }
  }
}
```

**Tests:**
- 4 Stats in Grid (2-col mobile, 4-col md)
- Section hat `bg-primary text-primary-fg`
- Prefix (€) und Suffix (kg) korrekt positioniert
- i18n-Switches

---

## Task 6: Testimonials (Section 6)

**Files:**
- Create: `src/components/marketing/landing/Testimonials.tsx`
- Create: `src/content/landing/testimonials.json`

**Testimonials.tsx (Skizze):**
```typescript
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';

interface Testimonial {
  quote: string;
  author: string;
  role: 'consumer' | 'producer' | 'municipal';
  location: string;
}

export function Testimonials() {
  const { t } = useTranslation('landing/testimonials');
  const items = t('items', { returnObjects: true }) as Testimonial[];

  return (
    <section className="py-16 md:py-24 bg-surface">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl md:text-4xl font-brand font-bold text-on-surface">
            {t('title')}
          </h2>
          <p className="text-lg text-on-surface/70 mt-3">
            {t('subtitle')}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {items.map((tm, idx) => (
            <Card key={idx} className="flex flex-col">
              <CardContent className="pt-6 flex-1">
                <Icon name="format_quote" size={32} className="text-primary mb-2" />
                <p className="text-on-surface/90 italic leading-relaxed">
                  „{tm.quote}"
                </p>
              </CardContent>
              <div className="px-6 pb-6 border-t pt-4">
                <div className="font-semibold text-on-surface">{tm.author}</div>
                <div className="text-sm text-on-surface/60 flex items-center gap-2 mt-1">
                  <Icon name={tm.role === 'producer' ? 'agriculture' : tm.role === 'municipal' ? 'account_balance' : 'person'} size={14} />
                  <span>{tm.role}</span>
                  <span>•</span>
                  <Icon name="location_on" size={14} />
                  <span>{tm.location}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
```

**testimonials.json (3 Beispiel-Quotes, austauschbar):**
```json
{
  "de": {
    "title": "Stimmen aus der Region",
    "subtitle": "Was Erzeuger, Verbraucher und Kommunen über WIRtschaft sagen.",
    "items": [
      {
        "quote": "Endlich kann ich meine Ernte direkt an die Menschen in der Region verkaufen, ohne den Umweg über den Großhandel.",
        "author": "Maria S.",
        "role": "producer",
        "location": "Demmin"
      },
      {
        "quote": "Ich weiß jetzt genau, wo mein Gemüse herkommt. Die Profile der Erzeuger sind Gold wert.",
        "author": "Thomas K.",
        "role": "consumer",
        "location": "Greifswald"
      },
      {
        "quote": "Als Gemeinde können wir endlich sehen, wie sich die regionale Wirtschaft entwickelt. Das Dashboard ist ein Traum.",
        "author": "Bürgermeister P.",
        "role": "municipal",
        "location": "Löcknitz"
      }
    ]
  },
  "en": {
    "title": "Voices from the region",
    "subtitle": "What producers, consumers and municipalities say about WIRtschaft.",
    "items": [
      { "quote": "...", "author": "Maria S.", "role": "producer", "location": "Demmin" },
      { "quote": "...", "author": "Thomas K.", "role": "consumer", "location": "Greifswald" },
      { "quote": "...", "author": "Mayor P.", "role": "municipal", "location": "Löcknitz" }
    ]
  }
}
```

**Tests:**
- 3 Testimonials in Grid
- Quote-Icon rendert
- Role-Icon korrekt (producer/agriculture, consumer/person, municipal/account_balance)
- i18n-Switches

---

## Task 7: NewsletterCTA (Section 7)

**Files:**
- Create: `src/components/marketing/landing/NewsletterCTA.tsx`
- Create: `src/content/landing/newsletter.json`

**NewsletterCTA.tsx (Skizze):**
```typescript
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@/components/ui/toast';

export function NewsletterCTA() {
  const { t } = useTranslation('landing/newsletter');
  const [email, setEmail] = useState('');

  const subscribe = useMutation({
    mutationFn: async (email: string) => {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error('Subscribe failed');
      return res.json();
    },
    onSuccess: () => {
      toast.success(t('success'));
      setEmail('');
    },
    onError: () => {
      toast.error(t('error'));
    },
  });

  return (
    <section className="py-16 md:py-24 bg-surface-variant/30">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="bg-surface rounded-2xl p-8 md:p-12 shadow-sm text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-primary-container text-primary flex items-center justify-center mb-4">
            <Icon name="mail" size={32} />
          </div>
          <h2 className="text-2xl md:text-3xl font-brand font-bold text-on-surface mb-3">
            {t('title')}
          </h2>
          <p className="text-on-surface/70 mb-6">
            {t('subtitle')}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (email) subscribe.mutate(email);
            }}
            className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
          >
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('emailPlaceholder')}
              className="flex-1"
              aria-label={t('emailPlaceholder')}
            />
            <Button type="submit" disabled={subscribe.isPending}>
              {subscribe.isPending ? (
                <Icon name="progress_activity" size={20} className="animate-spin mr-2" />
              ) : (
                <Icon name="send" size={20} className="mr-2" />
              )}
              {t('submit')}
            </Button>
          </form>

          <p className="text-xs text-on-surface/50 mt-4">
            {t('privacyHint')}{' '}
            <a href="/privacy" className="underline hover:text-primary">
              {t('privacyLink')}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
```

**POST /api/newsletter/subscribe (Server-Route, separat in Plan Welle 2 Marketing):**
- Zod-Validation: `z.object({ email: z.string().email() })`
- INSERT in `newsletter_subscribers` Tabelle (NEU in Welle 6)
- Honeypot + Rate-Limit
- Optional: Double-Opt-In (nur Beta-Phase ohne)

**Tests:**
- Form rendert mit Input + Submit
- Submit triggert Mutation
- Success-Toast bei Erfolg
- Privacy-Link verweist auf `/privacy`
- Loading-State zeigt Spinner

---

## Task 8: Footer 6-Spalten (Section 8)

**Files:**
- Create: `src/components/marketing/landing/Footer6Column.tsx`
- Create: `src/content/landing/footer.json`

**Footer6Column.tsx (Skizze):**
```typescript
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';

export function Footer6Column() {
  const { t } = useTranslation('landing/footer');

  const columns = [
    {
      title: t('columns.product.title'),
      links: [
        { label: t('columns.product.discover'), href: '/search' },
        { label: t('columns.product.map'), href: '/map' },
        { label: t('columns.product.producers'), href: '/producers' },
        { label: t('columns.product.beta'), href: '#beta-signup' },
      ],
    },
    {
      title: t('columns.company.title'),
      links: [
        { label: t('columns.company.about'), href: '/about' },
        { label: t('columns.company.careers'), href: '/careers' },
        { label: t('columns.company.press'), href: '/press' },
        { label: t('columns.company.blog'), href: '/blog' },
      ],
    },
    {
      title: t('columns.resources.title'),
      links: [
        { label: t('columns.resources.help'), href: '/help' },
        { label: t('columns.resources.community'), href: '/community' },
        { label: t('columns.resources.status'), href: '/status' },
        { label: t('columns.resources.pwa'), href: '/pwa-settings' },
      ],
    },
    {
      title: t('columns.producers.title'),
      links: [
        { label: t('columns.producers.become'), href: '#beta-signup' },
        { label: t('columns.producers.guide'), href: '/help/producer-guide' },
        { label: t('columns.producers.faq'), href: '/help/faq' },
      ],
    },
    {
      title: t('columns.legal.title'),
      links: [
        { label: t('columns.legal.imprint'), href: '/imprint' },
        { label: t('columns.legal.terms'), href: '/terms' },
        { label: t('columns.legal.privacy'), href: '/privacy' },
        { label: t('columns.legal.cookies'), href: '/cookies' },
      ],
    },
    {
      title: t('columns.contact.title'),
      links: [
        { label: 'hello@wirtschaft.de', href: 'mailto:hello@wirtschaft.de', icon: 'mail' },
        { label: '@wirtschaft_app', href: 'https://instagram.com/wirtschaft_app', icon: 'link' },
        { label: 'github.com/einkreativername/wirtschaft-webapp', href: 'https://github.com/einkreativername/wirtschaft-webapp', icon: 'code' },
      ],
    },
  ];

  return (
    <footer className="bg-surface-variant/50 border-t border-surface-variant">
      <div className="container mx-auto px-4 py-12">
        {/* Brand-Bereich oben */}
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6 mb-10 pb-10 border-b border-surface-variant">
          <Link to="/" className="flex items-center gap-2">
            <Icon name="eco" size={32} className="text-primary" filled />
            <span className="text-2xl font-brand font-bold text-on-surface">WIRtschaft</span>
          </Link>
          <p className="text-on-surface/70 max-w-md">
            {t('tagline')}
          </p>
        </div>

        {/* 6 Spalten Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="font-semibold text-on-surface mb-4 text-sm uppercase tracking-wide">
                {col.title}
              </h3>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-on-surface/70 hover:text-primary text-sm transition-colors flex items-center gap-1.5"
                    >
                      {'icon' in link && link.icon && (
                        <Icon name={link.icon as any} size={14} />
                      )}
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom-Bar */}
        <div className="mt-12 pt-8 border-t border-surface-variant flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-on-surface/60">
          <p>{t('copyright', { year: new Date().getFullYear() })}</p>
          <div className="flex items-center gap-4">
            <span>{t('madeWith')}</span>
            <select
              value={localStorage.getItem('wirtschaft.lang') || 'de'}
              onChange={(e) => {
                localStorage.setItem('wirtschaft.lang', e.target.value);
                window.location.reload();
              }}
              className="bg-transparent border border-outline rounded px-2 py-1 text-xs"
            >
              <option value="de">Deutsch</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
      </div>
    </footer>
  );
}
```

**footer.json (Spalten-Inhalte):**
```json
{
  "de": {
    "tagline": "Regionale Produkte. Direkt vom Erzeuger. Für Verbraucher, Erzeuger und Kommunen.",
    "columns": {
      "product": {
        "title": "Produkt",
        "discover": "Produkte entdecken",
        "map": "Karte",
        "producers": "Erzeuger finden",
        "beta": "Beta beitreten"
      },
      "company": {
        "title": "Unternehmen",
        "about": "Über uns",
        "careers": "Karriere",
        "press": "Presse",
        "blog": "Blog"
      },
      "resources": {
        "title": "Ressourcen",
        "help": "Hilfe-Center",
        "community": "Community",
        "status": "Status",
        "pwa": "PWA-Einstellungen"
      },
      "producers": {
        "title": "Für Erzeuger",
        "become": "Erzeuger werden",
        "guide": "Erzeuger-Guide",
        "faq": "FAQ"
      },
      "legal": {
        "title": "Rechtliches",
        "imprint": "Impressum",
        "terms": "AGB",
        "privacy": "Datenschutz",
        "cookies": "Cookie-Einstellungen"
      },
      "contact": {
        "title": "Kontakt"
      }
    },
    "copyright": "© {{year}} WIRtschaft. Alle Rechte vorbehalten.",
    "madeWith": "Mit Liebe zur Region gemacht."
  },
  "en": {
    "tagline": "Regional products. Direct from the producer. For consumers, producers and municipalities.",
    "columns": {
      "product": { "title": "Product", "discover": "Discover products", "map": "Map", "producers": "Find producers", "beta": "Join Beta" },
      "company": { "title": "Company", "about": "About us", "careers": "Careers", "press": "Press", "blog": "Blog" },
      "resources": { "title": "Resources", "help": "Help center", "community": "Community", "status": "Status", "pwa": "PWA settings" },
      "producers": { "title": "For producers", "become": "Become a producer", "guide": "Producer guide", "faq": "FAQ" },
      "legal": { "title": "Legal", "imprint": "Imprint", "terms": "Terms", "privacy": "Privacy", "cookies": "Cookie settings" },
      "contact": { "title": "Contact" }
    },
    "copyright": "© {{year}} WIRtschaft. All rights reserved.",
    "madeWith": "Made with love for the region."
  }
}
```

**Public-Pages-Links (verweisen auf Welle 6 Plan 07):**
- `/about`, `/careers`, `/press`, `/blog` (Company)
- `/community`, `/status`, `/pwa-settings`, `/help` (Resources)
- `/help/offline` (Footer-Cookie-Button → Offline-Help)

**Tests:**
- 6 Spalten rendern (1-col mobile, 3-col md, 6-col lg)
- Public-Pages-Links verlinken korrekt
- Brand-Logo oben, Copyright + Language-Switcher unten
- Mailto- und externe Links (GitHub, Instagram) korrekt

---

## Task 9: Landing-Komposition + Routing

**Files:**
- Create: `src/pages/marketing/Landing.tsx`
- Modify: `src/App.tsx` (Route)

**Landing.tsx:**
```typescript
import { HeroTrust } from '@/components/marketing/landing/HeroTrust';
import { ValuePropositionGrid } from '@/components/marketing/landing/ValuePropositionGrid';
import { TargetGroupsSplit } from '@/components/marketing/landing/TargetGroupsSplit';
import { HowItWorks } from '@/components/marketing/landing/HowItWorks';
import { ImpactStats } from '@/components/marketing/landing/ImpactStats';
import { Testimonials } from '@/components/marketing/landing/Testimonials';
import { NewsletterCTA } from '@/components/marketing/landing/NewsletterCTA';
import { Footer6Column } from '@/components/marketing/landing/Footer6Column';
import { BetaSignupForm } from '@/components/marketing/BetaSignupForm';

export function Landing() {
  return (
    <>
      <HeroTrust />
      <ValuePropositionGrid />
      <TargetGroupsSplit />
      <HowItWorks />
      <ImpactStats />
      <Testimonials />
      <div id="beta-signup" className="scroll-mt-16">
        <BetaSignupForm />
      </div>
      <NewsletterCTA />
      <Footer6Column />
    </>
  );
}
```

**App.tsx Route:**
```typescript
<Route path="/" element={<Landing />} />
```

**SEO Meta-Tags (per Page):**
```typescript
import { useEffect } from 'react';

export function Landing() {
  useEffect(() => {
    document.title = 'WIRtschaft — Regionale Produkte direkt vom Erzeuger';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', 'WIRtschaft verbindet lokale Produzenten mit Verbrauchern und Kommunen im Umkreis von 50 km.');
  }, []);

  return ( /* ... */ );
}
```

**Tests:**
- Landing rendert alle 8 Sections in korrekter Reihenfolge
- `#beta-signup` Anchor scrollt zu BetaSignupForm
- SEO-Titel wird gesetzt

---

## Definition of Done

- [ ] **8 Sections** in `Landing.tsx` komponiert: Hero+Trust, ValueProp, TargetGroups, HowItWorks, Impact, Testimonials, Newsletter, Footer
- [ ] **Municipal in TargetGroups** prominent (Primary-Background, Badge, eigene CTA `/about#municipal`)
- [ ] **Footer 6-Spalten** mit Public-Pages-Links (Company, Resources, Legal, Producers, Contact)
- [ ] **BetaSignupForm** in Landing eingebettet (Anchor `#beta-signup`)
- [ ] **Legal-Pages** (Imprint, Terms, Privacy, Cookies) im Footer verlinkt
- [ ] **i18n**: alle 8 Sections mit de + en Content
- [ ] **Material Symbols Rounded** für alle Icons (kein Lucide)
- [ ] **vite-imagetools** Hero-Image mit AVIF+WebP srcSet
- [ ] **SEO-Meta-Tags** per Page
- [ ] **CookieConsentBanner** + **BetaBanner** (aus Welle 4 Plan 02) auf Landing aktiv
- [ ] Tests: ≥ 70% Coverage
- [ ] All Quality-Gates PASSED

## Notes

- 8 Sections spiegeln den Pattern von dev.digital-dorf.de + decken alle 3 Zielgruppen (Consumer/Producer/**Municipal**) prominent ab
- Footer verlinkt direkt auf Public-Pages (Welle 6 Plan 07), kein 404-Issue
- Landing-Conversion: Hero-CTA → scrollt zu #beta-signup (BetaSignupForm in Section 7.5)
- Municipal-CTA geht NICHT zu Beta, sondern zu `/about#municipal` (separater Sales-Funnel)
- Newsletter ist zusätzlich zu Beta (Top-of-Funnel, niedrigere Hürde)
