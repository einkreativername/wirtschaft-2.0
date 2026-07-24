/**
 * Legal content EN (Welle 6 Plan 06) — placeholder; legal review before production.
 */
export const legalEn = {
  imprint: {
    title: 'Imprint',
    sections: [
      {
        heading: 'Information according to § 5 TMG (Germany)',
        body: `WIRtschaft 2.0 (Demo / Beta)
Sample Street 1
10115 Berlin
Germany

Represented by: [Name]
Contact: hello@wirtschaft.local
VAT ID: DE000000000 (placeholder)`,
      },
      {
        heading: 'Liability for content',
        body: `As a service provider we are responsible for our own content on these pages under general law. We are not obligated to monitor transmitted or stored third-party information.`,
      },
      {
        heading: 'Liability for links',
        body: `Our site may contain links to external third-party websites. We have no influence on their content and therefore cannot assume any liability for such content.`,
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    sections: [
      {
        heading: '1. Scope',
        body: `These terms apply to the use of the WIRtschaft platform and to purchase contracts between consumers/businesses and regional sellers via the platform.`,
      },
      {
        heading: '2. Contract formation',
        body: `Product listings are non-binding. A contract is formed upon order confirmation and successful payment. WIRtschaft operates the platform; the seller (group) is the contractual partner for goods/services.`,
      },
      {
        heading: '3. Delivery / pickup',
        body: `Pickup takes place at the seller’s pickup locations and slots. Delivery options are seller-specific.`,
      },
      {
        heading: '4. Withdrawal',
        body: `Consumers may have a statutory right of withdrawal where applicable. Exceptions (e.g. perishable goods) remain reserved.`,
      },
      {
        heading: '5. Liability',
        body: `We are fully liable for injury to life, body or health. Otherwise we are liable for intent and gross negligence; for slight negligence only for breach of material contractual duties.`,
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        heading: '1. Controller',
        body: `The controller for data processing is the operator of the WIRtschaft platform (see Imprint).`,
      },
      {
        heading: '2. Categories of data',
        body: `We process identity data (name, email), account data, order data, messages, technical logs (IP, user agent), and optionally location and push subscription data.`,
      },
      {
        heading: '3. Purposes & legal bases',
        body: `Processing for contract performance (Art. 6(1)(b) GDPR), legitimate interests in security and improvement (Art. 6(1)(f)), and consent where required (Art. 6(1)(a)), e.g. marketing cookies and web push.`,
      },
      {
        heading: '4. Retention',
        body: `Data is deleted when the purpose no longer applies and no statutory retention duties apply. Soft-deleted accounts are purged after the retention period.`,
      },
      {
        heading: '5. Your rights',
        body: `You have rights of access, rectification, erasure, restriction, portability and objection, and the right to lodge a complaint with a supervisory authority.`,
      },
    ],
  },
  cookies: {
    title: 'Cookie Policy',
    sections: [
      {
        heading: '1. What are cookies?',
        body: `Cookies are small text files stored on your device. We use strictly necessary cookies and optional analytics/marketing cookies based on consent.`,
      },
      {
        heading: '2. Cookies we use',
        body: `• Session/Auth (necessary): login state, CSRF protection
• Preferences (necessary): theme, language, cookie consent
• Analytics (optional): anonymous usage stats (e.g. Plausible, cookieless when possible)
• Push (optional): web-push subscription identifiers`,
      },
      {
        heading: '3. Opt-out',
        body: `You can reject optional cookies via the cookie banner or clear them in your browser settings. Strictly necessary cookies cannot be disabled.`,
      },
    ],
  },
} as const;
