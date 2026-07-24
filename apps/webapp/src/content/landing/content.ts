/** Landing content (de) — Welle 6 Plan 04 */
export const landingDe = {
  hero: {
    badge: 'Beta-Phase 2026',
    headline: 'Regionale Produkte. Direkt vom Erzeuger.',
    subheadline:
      'WIRtschaft verbindet lokale Produzenten mit Verbrauchern und Kommunen im Umkreis von 50 km. Frisch, transparent, fair.',
    ctaPrimary: 'Beta testen',
    ctaSecondary: "So funktioniert's",
    trustBarLabel: 'Unterstützt von',
  },
  valueProps: [
    { icon: 'location_on', title: 'Lokal', desc: 'Alles aus deiner Region — kurze Wege, frische Ware.' },
    { icon: 'handshake', title: 'Direkt', desc: 'Ohne Zwischenhändler. Mehr für Erzeuger, fair für dich.' },
    { icon: 'nest_eco_leaf', title: 'Frisch', desc: 'Saisonale Produkte, oft am selben Tag geerntet.' },
    { icon: 'visibility', title: 'Transparent', desc: 'Du siehst Herkunft, Hof und Abholort.' },
    { icon: 'groups', title: 'Gemeinschaft', desc: 'Nachbarschaft, Vereine und Betriebe vernetzen sich.' },
    { icon: 'eco', title: 'Nachhaltig', desc: 'Weniger Transport, weniger Verpackung, mehr Kreislauf.' },
  ],
  targetGroups: [
    {
      icon: 'shopping_bag',
      title: 'Verbraucher',
      desc: 'Entdecke Höfe und Handwerk in deiner Nähe. Bestellen, abholen, genießen.',
      cta: 'Entdecken',
      to: '/discover',
    },
    {
      icon: 'agriculture',
      title: 'Erzeuger',
      desc: 'Verkaufe regional, steuere Bestellungen und Abholslots in einem Dashboard.',
      cta: 'Als Betrieb starten',
      to: '/signup',
    },
    {
      icon: 'account_balance',
      title: 'Kommunen',
      desc: 'Stärke die regionale Wirtschaft mit Insights und Partner-Netzwerken.',
      cta: 'Mehr erfahren',
      to: '/about#municipal',
    },
  ],
  howItWorks: [
    { step: 1, icon: 'search', title: 'Finden', desc: 'Suche oder Karte — Betriebe und Produkte in 50 km.' },
    { step: 2, icon: 'shopping_cart', title: 'Bestellen', desc: 'In den Warenkorb, sicher bezahlen mit Stripe.' },
    { step: 3, icon: 'storefront', title: 'Abholen', desc: 'Am Hof oder Abholpunkt — frisch und persönlich.' },
  ],
  impact: [
    { value: '12 t', label: 'Lebensmittel gerettet*' },
    { value: '38 t', label: 'CO₂ vermieden*' },
    { value: '1,2 Mio €', label: 'an Erzeuger*' },
    { value: '240+', label: 'Partner-Standorte*' },
  ],
  impactNote: '*Illustrative Zielwerte der Beta — echte Kennzahlen folgen mit Live-Daten.',
  testimonials: [
    {
      quote: 'Endlich verkaufen wir direkt in die Nachbarschaft — ohne Markthallen-Stress.',
      name: 'Maria K.',
      role: 'Gärtnerei, Brandenburg',
    },
    {
      quote: 'Ich weiß, wo mein Essen herkommt. Die Abholung am Hof ist mein Wochenendritual.',
      name: 'Jonas W.',
      role: 'Verbraucher, Berlin',
    },
    {
      quote: 'Für die Gemeinde ein Gewinn: regionale Wertschöpfung wird sichtbar.',
      name: 'Claudia S.',
      role: 'Wirtschaftsförderung',
    },
  ],
  newsletter: {
    title: 'Bleib auf dem Laufenden',
    subtitle: 'Beta-News, neue Regionen und Tipps für regionale Küche. Max. 1× pro Monat.',
    placeholder: 'deine@email.de',
    submit: 'Anmelden',
    privacy: 'Mit dem Absenden stimmst du der Verarbeitung gemäß Datenschutz zu.',
  },
  beta: {
    title: 'Zur Beta anmelden',
    subtitle: 'Wir schalten schrittweise Regionen frei. Trag dich ein — wir melden uns.',
    name: 'Name (optional)',
    email: 'E-Mail',
    role: 'Ich bin…',
    roles: [
      { value: 'CONSUMER', label: 'Verbraucher:in' },
      { value: 'PRODUCER', label: 'Erzeuger:in / Betrieb' },
      { value: 'MUNICIPAL', label: 'Kommune / Verwaltung' },
    ],
    message: 'Nachricht (optional)',
    submit: 'Beta-Zugang anfragen',
    success: 'Danke! Wir melden uns per E-Mail.',
  },
  trustLogos: ['Regionalverband', 'Bio-Verband', 'Klimapartner', 'Open Source'],
} as const;
