/**
 * Legal content DE (Welle 6 Plan 06) — Platzhalter, anwaltlich prüfen vor Prod.
 */
export const legalDe = {
  imprint: {
    title: 'Impressum',
    sections: [
      {
        heading: 'Angaben gemäß § 5 TMG',
        body: `WIRtschaft 2.0 (Demo / Beta)
Musterstraße 1
10115 Berlin
Deutschland

Vertreten durch: [Name der vertretungsberechtigten Person]
Kontakt: hello@wirtschaft.local
USt-IdNr.: DE000000000 (Platzhalter)`,
      },
      {
        heading: 'Haftung für Inhalte',
        body: `Als Diensteanbieter sind wir gemäß § 7 Abs.1 TMG für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 TMG sind wir als Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen.`,
      },
      {
        heading: 'Haftung für Links',
        body: `Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr übernehmen.`,
      },
    ],
  },
  terms: {
    title: 'Allgemeine Geschäftsbedingungen',
    sections: [
      {
        heading: '1. Geltungsbereich',
        body: `Diese AGB gelten für die Nutzung der WIRtschaft-Plattform und den Abschluss von Kaufverträgen zwischen Verbrauchern/Unternehmen und regionalen Anbietern über die Plattform.`,
      },
      {
        heading: '2. Vertragsschluss',
        body: `Die Produktdarstellung ist freibleibend. Der Vertrag kommt mit Bestätigung der Bestellung und erfolgreicher Zahlung zustande. WIRtschaft tritt als Plattformbetreiber auf; Vertragspartner für die Ware/Dienstleistung ist der jeweilige Anbieter (Group).`,
      },
      {
        heading: '3. Lieferung / Abholung',
        body: `Abholung erfolgt an den vom Anbieter angegebenen Pickup-Locations und -Slots. Lieferoptionen sind anbieterspezifisch.`,
      },
      {
        heading: '4. Widerruf',
        body: `Verbrauchern steht ein gesetzliches Widerrufsrecht zu, soweit anwendbar. Ausnahmen (z. B. leicht verderbliche Waren) bleiben vorbehalten.`,
      },
      {
        heading: '5. Haftung',
        body: `Für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit haften wir unbeschränkt. Im Übrigen haften wir bei Vorsatz und grober Fahrlässigkeit; bei leichter Fahrlässigkeit nur bei Verletzung wesentlicher Vertragspflichten.`,
      },
    ],
  },
  privacy: {
    title: 'Datenschutzerklärung',
    sections: [
      {
        heading: '1. Verantwortlicher',
        body: `Verantwortlich für die Datenverarbeitung ist der Betreiber der WIRtschaft-Plattform (siehe Impressum).`,
      },
      {
        heading: '2. Datenkategorien',
        body: `Wir verarbeiten Stammdaten (Name, E-Mail), Kontodaten, Bestelldaten, Kommunikationsinhalte, technische Logs (IP, User-Agent) sowie optional Standort- und Push-Subscription-Daten.`,
      },
      {
        heading: '3. Zwecke & Rechtsgrundlagen',
        body: `Verarbeitung zur Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO), berechtigtem Interesse an Sicherheit und Verbesserung (Art. 6 Abs. 1 lit. f) sowie Einwilligung wo erforderlich (Art. 6 Abs. 1 lit. a), z. B. Marketing-Cookies und Web-Push.`,
      },
      {
        heading: '4. Speicherdauer',
        body: `Daten werden gelöscht, sobald der Zweck entfällt und keine gesetzlichen Aufbewahrungspflichten entgegenstehen. Soft-deleted Accounts werden nach Ablauf der Aufbewahrungsfrist endgültig gelöscht.`,
      },
      {
        heading: '5. Ihre Rechte',
        body: `Sie haben Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch sowie Beschwerde bei einer Aufsichtsbehörde.`,
      },
    ],
  },
  cookies: {
    title: 'Cookie-Richtlinie',
    sections: [
      {
        heading: '1. Was sind Cookies?',
        body: `Cookies sind kleine Textdateien, die auf Ihrem Gerät gespeichert werden. Wir nutzen technisch notwendige Cookies sowie optional Statistik-/Marketing-Cookies nach Einwilligung.`,
      },
      {
        heading: '2. Eingesetzte Cookies',
        body: `• Session/Auth (notwendig): Login-Status, CSRF-Schutz
• Preferences (notwendig): Theme, Sprache, Cookie-Consent
• Analytics (optional): anonyme Nutzungsstatistiken (z. B. Plausible, cookieless wenn möglich)
• Push (optional): Web-Push-Subscription-Identifier`,
      },
      {
        heading: '3. Opt-Out',
        body: `Sie können optionale Cookies jederzeit über den Cookie-Banner ablehnen bzw. in den Browser-Einstellungen löschen. Technisch notwendige Cookies können nicht deaktiviert werden.`,
      },
    ],
  },
} as const;

export type LegalDocKey = keyof typeof legalDe;
