# Welle 6 Plan 06: Legal-Pages (Imprint, Terms, Privacy, Cookies)

> **Status:** ✅ DONE (2026-07-24) | **Aufwand:** 0.5 Tage

## Goal

4 statische Legal-Pages (Markdown → React), i18n-fähig.

## Files

- Create: `src/content/legal/de/imprint.md`
- Create: `src/content/legal/de/terms.md`
- Create: `src/content/legal/de/privacy.md`
- Create: `src/content/legal/de/cookies.md`
- Create: `src/content/legal/en/imprint.md` (analog)
- Create: `src/content/legal/en/terms.md`
- Create: `src/content/legal/en/privacy.md`
- Create: `src/content/legal/en/cookies.md`
- Create: `src/pages/marketing/LegalPage.tsx` (Markdown-Renderer)

**LegalPage.tsx:**
```tsx
import { useParams, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import { loadLegalDoc } from '@/lib/legal';

export function LegalPage() {
  const { doc } = useParams<{ doc: string }>();
  const { i18n } = useTranslation();
  if (!['imprint', 'terms', 'privacy', 'cookies'].includes(doc!)) {
    return <Navigate to="/" replace />;
  }
  const content = loadLegalDoc(doc!, i18n.language);
  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl prose">
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  );
}
```

**Inhalte (Anwaltlich geprüft, hier nur Platzhalter):**
- Imprint: § 5 TMG (Anbieter, Adresse, Kontakt, Vertretungsberechtigte)
- Terms: Vertragsschluss, Lieferung, Widerruf, Haftung
- Privacy: DSGVO-konform, Datenkategorien, Speicherdauer, Rechte
- Cookies: Welche Cookies, Zweck, Opt-Out

**Routes:**
- `/imprint` → Imprint
- `/terms` → Terms
- `/privacy` → Privacy
- `/cookies` → Cookies

## Definition of Done

- [x] 4 Legal-Pages (de + en) — structured content modules
- [x] Prose-Styling (section layout)
- [x] Routes: `/imprint` `/terms` `/privacy` `/cookies`
- [x] SiteFooter auf AppShell
- [x] Tests green
- [x] All Quality-Gates PASSED
