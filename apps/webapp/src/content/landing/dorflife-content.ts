/**
 * Digital Dorflife — Brand-Content (DE/EN).
 *
 * Single Source of Truth für die Dorflife-Landing-Page.
 * Wird automatisch geladen, wenn `data-brand="dorflife"` aktiv ist.
 *
 * Erzählt die Story: Vom Food-Markt (V1) zur kritischen Infrastruktur (V2).
 * Visualisiert die 4-Schichten-Architektur und die 7 Dorf-Agenten.
 */
export const dorflifeContent = {
  de: {
    badge: 'Digital Dorflife — das Betriebssystem für krisenfeste Regionen',
    headline: 'Vom Nischenmarkt zur kritischen Infrastruktur.',
    subheadline:
      'Eine dezentrale Edge-Cloud-Architektur für lokale Wertschöpfung, Resilienz und digitale Souveränität. Datenhoheit bleibt bei der Kommune. Dienste laufen auch ohne globale Cloud — 48 Stunden offline.',

    problem: {
      title: 'Systemfehler: Globale Effizienz vs. Lokale Resilienz',
      left: {
        heading: 'Globale Effizienz',
        subhead: 'Fragil — maximaler Durchsatz, ein Knoten fällt aus, das System kollabiert.',
        quote: '"Der Apfel aus Neuseeland ist hochverfügbar, der vom Bauern nebenan ist ein logistischer Blindflug."',
      },
      right: {
        heading: 'Lokale Resilienz',
        subhead: 'Krisenfest — dezentrales Myzel-Netzwerk stärkt Bürger vor Ort.',
        quote: '"Datenintelligenz für Bürger vor Ort. Abläufe vereinfachen. Gemeinden krisenfest machen."',
      },
    },

    layers: {
      title: 'Die 4-Schichten-Architektur',
      subhead: 'Ein Ökosystem aus Interaktion, Logik, Hardware und Operations.',
      items: [
        {
          no: 1,
          name: 'Interaktion (M-CUX)',
          tagline: 'Voice & Scan-to-Service',
          desc: 'Zero-UI: keine Menüs, keine Formulare, keine Beamtensprache. KI extrahiert Dialekt, Kontext, Bilder und GPS in maschinenlesbare Lösungswege.',
          icon: 'graphic_eq',
          accent: 'primary',
        },
        {
          no: 2,
          name: 'Logik (KFL)',
          tagline: 'Context-Flow-Layer',
          desc: 'Das kognitive Herzkreislauf-System: Informationen fließen proaktiv exakt dorthin, wo sie in dieser Millisekunde relevant sind.',
          icon: 'account_tree',
          accent: 'accent',
        },
        {
          no: 3,
          name: 'Hardware (Myzel-Prinzip)',
          tagline: 'Dezentrale Edge Nodes',
          desc: 'Drei Knoten-Typen vor Ort: Leaf-Node (Straßenlaterne), Cluster-Head (Hofladen), Municipal-Node (Rathaus). Datenhoheit bleibt im Dorf.',
          icon: 'hub',
          accent: 'primary',
        },
        {
          no: 4,
          name: 'Operations (OpenClaw)',
          tagline: 'Multi-Agenten KI-Orchestrierung',
          desc: 'Bürokratie in Lichtgeschwindigkeit: spezialisierte KI-Agenten, orchestriert über Telegram, entlasten die Verwaltung.',
          icon: 'smart_toy',
          accent: 'accent',
        },
      ],
    },

    principles: {
      title: 'Was uns trägt',
      subhead: 'Vier Prinzipien, die das Dorflife-Versprechen einlösen.',
      items: [
        {
          icon: 'shield',
          title: 'Krisenfest',
          desc: '48h Offline-Garantie. Store-and-Forward synchronisiert nahtlos mit der Haupt-Cloud, sobald die Verbindung zurück ist.',
        },
        {
          icon: 'place',
          title: 'Lokal',
          desc: 'Datenhoheit bleibt strikt bei der Kommune. Sensible Transaktionsdaten verlassen den physischen Radius des Dorfes nicht.',
        },
        {
          icon: 'account_tree',
          title: 'Dezentral',
          desc: 'Keine zentrale Cloud-Silo. Edge-Nodes vor Ort; das Myzel-Netzwerk verbindet sie zu einem resilienten Ganzen.',
        },
        {
          icon: 'lock',
          title: 'Souverän',
          desc: 'Open-Source-Kern. Datenschutz first. Der Bürger entscheidet aktiv, welche Ringe seiner Digitalen Aura sichtbar sind.',
        },
      ],
    },

    agents: {
      title: 'Das Agenten-Cluster',
      subhead:
        'Spezialisierte KI-Agenten, orchestriert über OpenClaw. Jeder kennt sein Dorf, jede Aufgabe.',
      items: [
        { name: 'dorf-main', role: 'Generalist', desc: 'Routing, Dispatching, Fallback.' },
        { name: 'dorf-housing', role: 'Wohnen & Bauen', desc: 'Mietverträge, Bauanträge, Hausverwaltung.' },
        { name: 'dorf-contractors', role: 'Handwerk', desc: 'Aufträge, Kapazitäten, Material.' },
        { name: 'dorf-aura', role: 'Privacy-First', desc: 'Opt-in Ringe, Standort-Kontext.' },
        {
          name: 'dorf-wirtschaft-bridge',
          role: 'Marktplatz',
          desc: 'Nahtlose Brücke zum bestehenden Wirtschaft-2.0-Marktplatz.',
        },
        { name: 'dorf-archivist', role: 'Langzeitarchiv', desc: 'Kommunales Gedächtnis, revisionssicher.' },
        { name: 'dorf-governance', role: 'Verwaltung', desc: 'Anträge, Auskünfte, Terminplanung.' },
      ],
    },

    transition: {
      title: 'Der methodische Pivot: 100% Transferierbarkeit',
      v1: {
        label: 'V1: WIRtschaft',
        bullets: [
          'B2C Food-Markt',
          'Saisonal',
          'Volatile Transaktionsgebühren',
          'Hauchdünne Margen',
        ],
      },
      v2: {
        label: 'V2: Digital Dorflife',
        bullets: [
          'B2G Infrastruktur',
          'Universeller Alltagsbedarf',
          'Stabile Kommunal-Lizenzen',
          'Ankerkunden mit langfristigen Verträgen',
        ],
      },
    },

    cta: {
      title: 'Bereit, dein Dorf krisenfest zu machen?',
      subhead: 'Wir schalten schrittweise Kommunen frei. Trag dich ein — wir melden uns.',
      primary: 'Kommune anmelden',
      secondary: 'Pilot-Region werden',
    },
  },

  en: {
    badge: 'Digital Dorflife — the operating system for crisis-resilient regions',
    headline: 'From niche market to critical infrastructure.',
    subheadline:
      'A decentralized edge-cloud architecture for local value creation, resilience, and digital sovereignty. Data sovereignty stays with the municipality. Services run even without the global cloud — 48 hours offline.',

    problem: {
      title: 'System failure: Global efficiency vs. local resilience',
      left: {
        heading: 'Global efficiency',
        subhead: 'Fragile — maximum throughput, one node fails, the system collapses.',
        quote: '"The apple from New Zealand is highly available; the one from the farmer next door is a logistical blind spot."',
      },
      right: {
        heading: 'Local resilience',
        subhead: 'Crisis-proof — a decentralized mycelium network empowers citizens on the ground.',
        quote: '"Data intelligence for citizens on the ground. Simplify processes. Make communities crisis-resilient."',
      },
    },

    layers: {
      title: 'The 4-layer architecture',
      subhead: 'An ecosystem of interaction, logic, hardware, and operations.',
      items: [
        {
          no: 1,
          name: 'Interaction (M-CUX)',
          tagline: 'Voice & Scan-to-Service',
          desc: 'Zero-UI: no menus, no forms, no bureaucratic language. AI extracts dialect, context, images, and GPS into machine-readable solutions.',
          icon: 'graphic_eq',
          accent: 'primary',
        },
        {
          no: 2,
          name: 'Logic (KFL)',
          tagline: 'Context-Flow-Layer',
          desc: 'The cognitive circulatory system: information flows proactively to exactly where it matters in this millisecond.',
          icon: 'account_tree',
          accent: 'accent',
        },
        {
          no: 3,
          name: 'Hardware (Mycelium principle)',
          tagline: 'Decentralized edge nodes',
          desc: 'Three node types on the ground: leaf-node (street lamp), cluster-head (farm shop), municipal-node (town hall). Data sovereignty stays in the village.',
          icon: 'hub',
          accent: 'primary',
        },
        {
          no: 4,
          name: 'Operations (OpenClaw)',
          tagline: 'Multi-agent AI orchestration',
          desc: 'Bureaucracy at the speed of light: specialized AI agents, orchestrated via Telegram, offload administrative work.',
          icon: 'smart_toy',
          accent: 'accent',
        },
      ],
    },

    principles: {
      title: 'What carries us',
      subhead: 'Four principles that deliver on the Dorflife promise.',
      items: [
        {
          icon: 'shield',
          title: 'Crisis-proof',
          desc: '48h offline guarantee. Store-and-forward synchronizes seamlessly with the main cloud once the connection is back.',
        },
        {
          icon: 'place',
          title: 'Local',
          desc: 'Data sovereignty stays strictly with the municipality. Sensitive transaction data never leaves the physical radius of the village.',
        },
        {
          icon: 'account_tree',
          title: 'Decentralized',
          desc: 'No central cloud silo. Edge nodes on the ground; the mycelium network connects them into a resilient whole.',
        },
        {
          icon: 'lock',
          title: 'Sovereign',
          desc: 'Open-source core. Privacy first. The citizen actively decides which rings of their digital aura are visible.',
        },
      ],
    },

    agents: {
      title: 'The agent cluster',
      subhead:
        'Specialized AI agents, orchestrated via OpenClaw. Each knows its village, each task.',
      items: [
        { name: 'dorf-main', role: 'Generalist', desc: 'Routing, dispatching, fallback.' },
        { name: 'dorf-housing', role: 'Housing & building', desc: 'Leases, building permits, property management.' },
        { name: 'dorf-contractors', role: 'Trades', desc: 'Jobs, capacity, materials.' },
        { name: 'dorf-aura', role: 'Privacy-first', desc: 'Opt-in rings, location context.' },
        {
          name: 'dorf-wirtschaft-bridge',
          role: 'Marketplace',
          desc: 'Seamless bridge to the existing Wirtschaft-2.0 marketplace.',
        },
        { name: 'dorf-archivist', role: 'Long-term archive', desc: 'Municipal memory, audit-proof.' },
        { name: 'dorf-governance', role: 'Administration', desc: 'Applications, inquiries, scheduling.' },
      ],
    },

    transition: {
      title: 'The methodological pivot: 100% transferability',
      v1: {
        label: 'V1: WIRtschaft',
        bullets: [
          'B2C food market',
          'Seasonal',
          'Volatile transaction fees',
          'Paper-thin margins',
        ],
      },
      v2: {
        label: 'V2: Digital Dorflife',
        bullets: [
          'B2G infrastructure',
          'Universal everyday needs',
          'Stable municipal licenses',
          'Anchor customers with long-term contracts',
        ],
      },
    },

    cta: {
      title: 'Ready to make your village crisis-resilient?',
      subhead: 'We unlock municipalities step by step. Sign up — we will get in touch.',
      primary: 'Register municipality',
      secondary: 'Become a pilot region',
    },
  },
} as const;

export type DorflifeContent = typeof dorflifeContent.de;
