export const publicContent = {
  about: {
    title: 'Über uns',
    hero: 'Lokale Wirtschaftskreisläufe. Fair. Transparent. Nah.',
    mission:
      'WIRtschaft verbindet Erzeuger, Handwerk und Kommunen im Umkreis von 50 km. Wir glauben, dass regionales Wirtschaften die Zukunft ist — fair für Betriebe, transparent für Verbraucher, stark für Gemeinden.',
    drivers: [
      { title: 'Lokal stärken', desc: 'Geld und Wertschöpfung bleiben in der Region.' },
      { title: 'Transparenz', desc: 'Du weißt, wo dein Essen und Handwerk herkommt.' },
      { title: 'Klimaschutz', desc: 'Kurze Wege, weniger Verpackung, frische Produkte.' },
    ],
    team: [
      { name: 'Alex', role: 'Produkt & Landwirtschaft' },
      { name: 'Sam', role: 'Engineering' },
      { name: 'Kim', role: 'Kommunen & Partnerschaften' },
    ],
    municipal: {
      title: 'Für Kommunen',
      intro:
        'Stärken Sie die regionale Wirtschaft mit Insights, Partner-Netzwerken und verifizierten Betrieben.',
      features: [
        { icon: 'dashboard', title: 'Dashboard', desc: 'Überblick über Partner und Aktivität in der Region.' },
        { icon: 'verified', title: 'Verifizierung', desc: 'Vertrauenswürdige Betriebe für Bürger und Verwaltung.' },
        { icon: 'analytics', title: 'Berichte', desc: 'Kennzahlen für Wirtschaftsförderung (demnächst).' },
      ],
      contact: 'kommunen@wirtschaft.local',
    },
  },
  careers: {
    title: 'Karriere',
    intro: 'Wir bauen die Plattform für regionale Wirtschaft — remote-freundlich, impact-driven.',
    jobs: [
      {
        title: 'Full-Stack Engineer (m/w/d)',
        location: 'Remote / Berlin',
        type: 'Vollzeit',
        desc: 'React, Node, Postgres — Features für Marketplace und Admin.',
      },
      {
        title: 'Community Manager Region (m/w/d)',
        location: 'Brandenburg / Hybrid',
        type: 'Teilzeit',
        desc: 'Onboarding von Höfen und Kommunen, Events, Feedback.',
      },
      {
        title: 'Werkstudent:in Design (m/w/d)',
        location: 'Remote',
        type: 'Werkstudent',
        desc: 'UI-Systeme, Landing-Pages, Illustrationen.',
      },
    ],
    cta: 'Bewerbung an careers@wirtschaft.local',
  },
  press: {
    title: 'Presse',
    intro: 'Material und Ansprechpartner für Journalist:innen.',
    contact: 'press@wirtschaft.local',
    kit: [
      'Logo-Pack (SVG/PNG) — auf Anfrage',
      'Produkt-Screenshots — auf Anfrage',
      'Gründer-Bios — auf Anfrage',
    ],
    releases: [
      {
        date: '2026-07-01',
        title: 'WIRtschaft 2.0 Beta startet',
        body: 'Regionale Marketplace-Plattform öffnet die Beta für ausgewählte Regionen.',
      },
    ],
  },
  community: {
    title: 'Community',
    intro: 'Tausche dich mit Erzeugern, Verbrauchern und Kommunen aus.',
    links: [
      { label: 'Discord (demnächst)', href: '#', external: false },
      { label: 'GitHub Discussions', href: 'https://github.com/einkreativername/wirtschaft-2.0', external: true },
      { label: 'Kontakt', href: 'mailto:hello@wirtschaft.local', external: true },
    ],
  },
  helpOffline: {
    title: 'Hilfe: Offline',
    intro: 'Was tun, wenn die App offline ist?',
    items: [
      {
        q: 'Warum sehe ich keine Daten?',
        a: 'Ohne Netzverbindung laden wir keine Live-Katalogdaten. Geöffnete Seiten können im Browser-Cache liegen.',
      },
      {
        q: 'Wie leere ich den Cache?',
        a: 'Browser-Einstellungen → Website-Daten für diese Domain löschen. Danach neu laden.',
      },
      {
        q: 'Push-Benachrichtigungen?',
        a: 'Push braucht Netz. Ohne Verbindung werden Notifications verzögert zugestellt.',
      },
    ],
  },
  blog: {
    title: 'Blog',
    posts: [
      {
        slug: 'beta-launch',
        title: 'Beta-Launch: Was dich erwartet',
        date: '2026-07-01',
        excerpt: 'Karte, Suche, Warenkorb und Abholung — der erste Schnitt der neuen Plattform.',
      },
      {
        slug: 'regional-vs-global',
        title: 'Warum 50 km reichen',
        date: '2026-06-15',
        excerpt: 'Kurze Wege, frische Produkte und echte Beziehungen zu Erzeugern.',
      },
    ],
  },
} as const;
