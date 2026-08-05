/**
 * MetaTags — react-helmet-async wrapper for dynamic SEO meta.
 *
 * Usage:
 *   <MetaTags title="..." description="..." ogImage="/products/foo.png" />
 *
 * Defaults to the index.html values (WIRtschaft landing) when omitted.
 */
import { Helmet } from 'react-helmet-async';

const DEFAULTS = {
  title: 'WIRtschaft — Regionale Produkte. Direkt vom Erzeuger.',
  description:
    'WIRtschaft verbindet lokale Produzenten mit Verbrauchern und Kommunen im Umkreis von 50 km. Frisch, transparent, fair.',
  ogImage: '/og-image.png',
  siteName: 'WIRtschaft',
  locale: 'de_DE',
} as const;

interface MetaTagsProps {
  title?: string;
  description?: string;
  ogImage?: string;
  noindex?: boolean;
}

export function MetaTags({
  title = DEFAULTS.title,
  description = DEFAULTS.description,
  ogImage = DEFAULTS.ogImage,
  noindex = false,
}: MetaTagsProps = {}) {
  const fullTitle = title === DEFAULTS.title ? title : `${title} — WIRtschaft`;
  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />

      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
    </Helmet>
  );
}
