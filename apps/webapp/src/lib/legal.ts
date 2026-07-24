import { legalDe, type LegalDocKey } from '../content/legal/de.js';
import { legalEn } from '../content/legal/en.js';

export const LEGAL_DOCS = ['imprint', 'terms', 'privacy', 'cookies'] as const;
export type LegalDoc = (typeof LEGAL_DOCS)[number];

export function isLegalDoc(value: string): value is LegalDoc {
  return (LEGAL_DOCS as readonly string[]).includes(value);
}

export function loadLegalDoc(doc: LegalDoc, language?: string) {
  const lang = (language ?? 'de').toLowerCase().startsWith('en') ? 'en' : 'de';
  const pack = lang === 'en' ? legalEn : legalDe;
  return pack[doc as LegalDocKey];
}
