import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { isLegalDoc, loadLegalDoc, type LegalDoc } from '../../lib/legal.js';

interface LegalPageProps {
  /** When used as direct route element without :doc param */
  doc?: LegalDoc;
}

export function LegalPage({ doc: docProp }: LegalPageProps) {
  const { i18n } = useTranslation();
  const doc = docProp;

  if (!doc || !isLegalDoc(doc)) {
    return <Navigate to="/" replace />;
  }

  const content = loadLegalDoc(doc, i18n.language);

  return (
    <article className="container mx-auto px-4 py-10 max-w-3xl" data-testid={`legal-${doc}`}>
      <nav className="text-sm text-muted-foreground mb-6">
        <Link to="/" className="hover:text-foreground">
          Start
        </Link>
        <span className="mx-2">/</span>
        <span>{content.title}</span>
      </nav>
      <h1 className="text-3xl font-bold tracking-tight mb-8">{content.title}</h1>
      <div className="space-y-8">
        {content.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-xl font-semibold mb-2">{section.heading}</h2>
            <p className="text-muted-foreground whitespace-pre-line leading-relaxed">
              {section.body}
            </p>
          </section>
        ))}
      </div>
      <p className="mt-10 text-xs text-muted-foreground border-t pt-4">
        Platzhalter-Text — vor Produktion anwaltlich prüfen.
      </p>
    </article>
  );
}
