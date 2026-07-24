# Welle 6 Plan 07: Public-Pages (8 Pages)

> **Status:** ✅ DONE (2026-07-24) | **Repo:** wirtschaft-webapp | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/welle-6/README.md`
> **Quelle:** dev.digital-dorf.de-Evaluation — 8 Public-Pages in 1.0 vorhanden, in 2.0-Spec fehlend → hinzugefügt
> **Pattern:** Statisches Markdown + i18n (de + en), Routes ohne Auth-Guard, SEO-optimiert

## Goal

8 öffentliche Pages, die im Footer der Landing-Page (Welle 6 Plan 04) verlinkt sind und die kompletten Marketing-/Support-Anforderungen abdecken: About, Careers, Press, Blog, Community, Status, PWA-Settings, Help-Offline.

## Architektur

```
src/pages/public/
├── About.tsx                 # /about (Story + Team + Municipal-Bereich)
├── Careers.tsx               # /careers (Offene Stellen + Bewerbungs-CTA)
├── Press.tsx                 # /press (Pressematerial + Logo-Pack)
├── Blog.tsx                  # /blog (Artikel-Liste + Detail)
├── Community.tsx             # /community (Forum-Embed / Discord-Link)
├── Status.tsx                # /status (System-Health-Badge)
├── PwaSettings.tsx           # /pwa-settings (PWA-Management)
└── help/
    └── Offline.tsx           # /help/offline

src/content/public/            # Statisches Markdown + i18n
├── about/
│   ├── de.md
│   └── en.md
├── careers/
│   ├── de.md
│   └── en.md
├── press/
│   ├── de.md
│   ├── en.md
│   └── logos/                 # Logo-Pack (SVG, PNG)
├── blog/
│   ├── de/
│   │   ├── 2026-08-01-launch.md
│   │   └── ...
│   └── en/
│       └── ...
├── community/                # Forum/Discord-Konfiguration
└── help/
    ├── offline/de.md
    └── offline/en.md
```

## Page-Übersicht (8 Pages)

| # | Page | Route | Quelle | Auth | i18n | Content-Typ |
|---|------|-------|--------|------|------|-------------|
| 1 | About | `/about` | Markdown | ❌ | de+en | Statisch + Municipal-Section |
| 2 | Careers | `/careers` | Markdown | ❌ | de+en | Statisch (1.0-Pattern: 3-5 Stellen) |
| 3 | Press | `/press` | Markdown + Assets | ❌ | de+en | Logo-Pack + Pressemitteilungen |
| 4 | Blog | `/blog` + `/blog/:slug` | Markdown (gray-matter) | ❌ | de+en | Artikel-Liste + Detail-Page |
| 5 | Community | `/community` | Config + Embed | ❌ | de+en | Discord-Embed oder Forum-Links |
| 6 | Status | `/status` | Live-API (`/api/status`) | ❌ | de+en | System-Health-Dashboard |
| 7 | PWA-Settings | `/pwa-settings` | Client-State | ✅ Consumer | de+en | PWA-Management-UI |
| 8 | Help/Offline | `/help/offline` | Markdown | ❌ | de+en | Offline-FAQ + Cache-Clear-Button |

---

## Task 1: About-Page (`/about`)

**Files:**
- Create: `src/pages/public/About.tsx`
- Create: `src/content/public/about/de.md`
- Create: `src/content/public/about/en.md`
- Create: `src/components/public/AboutHero.tsx`
- Create: `src/components/public/MunicipalSection.tsx`
- Create: `src/components/public/TeamGrid.tsx`

**About.tsx (Skizze):**
```typescript
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AboutHero } from '@/components/public/AboutHero';
import { MunicipalSection } from '@/components/public/MunicipalSection';
import { TeamGrid } from '@/components/public/TeamGrid';
import { useTranslation } from 'react-i18next';
import { Markdown } from '@/components/ui/Markdown';

export function About() {
  const { i18n } = useTranslation();
  const [content, setContent] = useState<string>('');

  useEffect(() => {
    document.title = 'Über uns — WIRtschaft';
    fetch(`/content/about/${i18n.language}.md`)
      .then((r) => r.text())
      .then(setContent);
  }, [i18n.language]);

  return (
    <article className="min-h-screen">
      <AboutHero />
      <div className="container mx-auto px-4 py-16 max-w-3xl">
        <Markdown content={content} />
      </div>
      <div id="municipal">
        <MunicipalSection />
      </div>
      <TeamGrid />
    </article>
  );
}
```

**about/de.md (Beispiel-Content):**
```markdown
# Unsere Mission

WIRtschaft verbindet lokale Produzenten mit Verbrauchern und Kommunen
im Umkreis von 50 km. Wir glauben, dass regionale Wirtschaftskreisläufe
die Zukunft sind — fair, transparent, nachhaltig.

## Was uns antreibt

- **Lokal stärken**: Geld bleibt in der Region.
- **Transparenz schaffen**: Du weißt, wo dein Essen herkommt.
- **Klimaschutz**: Kurze Wege, weniger Verpackung, frische Produkte.

## Unser Team

Wir sind ein kleines Team aus Mecklenburg-Vorpommern mit Wurzeln in
Landwirtschaft, Software und Kommunalpolitik.
```

**MunicipalSection.tsx (Skizze — verlinkt von Landing-CTA):**
```typescript
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';

export function MunicipalSection() {
  const { t } = useTranslation('public/about/municipal');

  return (
    <section className="py-16 md:py-24 bg-primary text-primary-fg">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex items-center gap-3 mb-6">
          <Icon name="account_balance" size={32} />
          <h2 className="text-3xl md:text-4xl font-brand font-bold">
            {t('title')}
          </h2>
        </div>
        <p className="text-lg opacity-90 mb-8 max-w-prose">
          {t('intro')}
        </p>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Feature icon="dashboard" title={t('features.dashboard.title')} desc={t('features.dashboard.desc')} />
          <Feature icon="verified" title={t('features.verify.title')} desc={t('features.verify.desc')} />
          <Feature icon="analytics" title={t('features.reports.title')} desc={t('features.reports.desc')} />
        </div>

        <div className="flex flex-wrap gap-3">
          <Button size="lg" variant="secondary" asChild>
            <a href="mailto:kommunen@wirtschaft.de">
              <Icon name="mail" size={20} className="mr-2" />
              {t('cta.contact')}
            </a>
          </Button>
          <Button size="lg" variant="outline" asChild className="bg-transparent border-primary-fg text-primary-fg hover:bg-primary-fg/10">
            <a href="/about#municipal-pilot">
              {t('cta.pilot')}
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}

function Feature({ icon, title, desc }: { icon: any; title: string; desc: string }) {
  return (
    <div>
      <Icon name={icon} size={28} className="mb-3" />
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm opacity-80">{desc}</p>
    </div>
  );
}
```

**Tests:**
- About rendert Hero + Markdown-Content + Municipal-Section + Team-Grid
- Markdown-Content wechselt mit i18n-Sprache
- Municipal-Section hat `id="municipal"` (Anchor für Landing-CTA)
- Municipal CTA linkt auf `mailto:kommunen@wirtschaft.de`
- SEO-Meta-Tags korrekt

---

## Task 2: Careers-Page (`/careers`)

**Files:**
- Create: `src/pages/public/Careers.tsx`
- Create: `src/content/public/careers/de.md`
- Create: `src/content/public/careers/en.md`

**Careers.tsx (Skizze — Markdown-driven Job-Liste):**
```typescript
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';
import { Markdown } from '@/components/ui/Markdown';
import matter from 'gray-matter';

interface Job {
  title: string;
  location: string;
  type: 'full-time' | 'part-time' | 'internship';
  description: string;
}

export function Careers() {
  const { i18n } = useTranslation();
  const [content, setContent] = useState<string>('');
  const [jobs, setJobs] = useState<Job[]>([]);

  useEffect(() => {
    document.title = 'Karriere — WIRtschaft';
    fetch(`/content/careers/${i18n.language}.md`)
      .then((r) => r.text())
      .then(setContent);
    // Jobs separat aus JSON-Liste
    fetch(`/content/careers/jobs.${i18n.language}.json`)
      .then((r) => r.json())
      .then(setJobs);
  }, [i18n.language]);

  return (
    <article className="min-h-screen">
      <div className="container mx-auto px-4 py-16 max-w-3xl">
        <Markdown content={content} />
      </div>
      <section className="py-12 bg-surface-variant/30">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-2xl font-brand font-bold mb-6">Offene Stellen</h2>
          <div className="space-y-4">
            {jobs.map((job, idx) => (
              <Card key={idx}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle>{job.title}</CardTitle>
                      <CardDescription className="flex items-center gap-3 mt-1">
                        <span className="flex items-center gap-1">
                          <Icon name="location_on" size={14} />
                          {job.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Icon name="schedule" size={14} />
                          {job.type}
                        </span>
                      </CardDescription>
                      <p className="text-sm mt-3">{job.description}</p>
                    </div>
                    <Button asChild>
                      <a href={`mailto:jobs@wirtschaft.de?subject=${encodeURIComponent(job.title)}`}>
                        Bewerben
                      </a>
                    </Button>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
```

**careers/jobs.de.json (Beispiel):**
```json
[
  {
    "title": "Full-Stack-Entwickler (m/w/d)",
    "location": "Greifswald / Remote",
    "type": "full-time",
    "description": "Du arbeitest an der WIRtschaft-Plattform (React + Node.js + Postgres)."
  },
  {
    "title": "Community-Manager (m/w/d)",
    "location": "Mecklenburg-Vorpommern",
    "type": "part-time",
    "description": "Du betreust Erzeuger, Verbraucher und Kommunen in der Beta-Phase."
  }
]
```

**Tests:**
- Markdown + Job-Liste rendern
- Bewerben-Button linkt auf mailto mit korrektem Subject
- Leere Job-Liste zeigt Fallback ("Aktuell keine offenen Stellen")

---

## Task 3: Press-Page (`/press`)

**Files:**
- Create: `src/pages/public/Press.tsx`
- Create: `src/content/public/press/de.md`
- Create: `src/content/public/press/en.md`
- Create: `src/content/public/press/logos/{logo-primary.svg,logo-mono.svg,logo-icon.svg}`

**Press.tsx (Skizze — Logo-Pack + Downloads):**
```typescript
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';
import { Markdown } from '@/components/ui/Markdown';

export function Press() {
  const { i18n, t } = useTranslation();

  useEffect(() => {
    document.title = 'Presse — WIRtschaft';
  }, []);

  return (
    <article className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-brand font-bold mb-3">Presse</h1>
      <p className="text-lg text-on-surface/70 mb-12">
        Materialien für Journalist:innen, Blogger:innen und Multiplikator:innen.
      </p>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Logo-Pack</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { name: 'Logo (Primary)', file: 'logo-primary.svg' },
            { name: 'Logo (Monochrome)', file: 'logo-mono.svg' },
            { name: 'Icon', file: 'logo-icon.svg' },
          ].map((asset) => (
            <Card key={asset.file}>
              <CardContent className="p-6 flex flex-col items-center">
                <img
                  src={`/content/press/logos/${asset.file}`}
                  alt={asset.name}
                  className="h-20 mb-4"
                />
                <Button asChild variant="outline" size="sm">
                  <a href={`/content/press/logos/${asset.file}`} download>
                    <Icon name="download" size={16} className="mr-2" />
                    {asset.name}
                  </a>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Pressemitteilungen</h2>
        <Markdown content={t('pressReleases')} />
      </section>

      <section>
        <h2 className="text-2xl font-semibold mb-4">Pressekontakt</h2>
        <Card>
          <CardHeader>
            <CardTitle>Sebi Bm</CardTitle>
            <p className="text-sm text-on-surface/70">Gründer & Geschäftsführer</p>
            <div className="flex flex-col gap-2 mt-3">
              <a href="mailto:presse@wirtschaft.de" className="flex items-center gap-2 text-sm hover:text-primary">
                <Icon name="mail" size={16} />
                presse@wirtschaft.de
              </a>
              <a href="tel:+491234567890" className="flex items-center gap-2 text-sm hover:text-primary">
                <Icon name="call" size={16} />
                +49 123 456 7890
              </a>
            </div>
          </CardHeader>
        </Card>
      </section>
    </article>
  );
}
```

**Tests:**
- 3 Logo-Cards rendern mit Download-Button
- Pressekontakt verlinkt auf mailto + tel
- Markdown-Inhalt korrekt

---

## Task 4: Blog (`/blog` + `/blog/:slug`)

**Files:**
- Create: `src/pages/public/Blog.tsx` (Liste)
- Create: `src/pages/public/BlogPost.tsx` (Detail)
- Create: `src/content/public/blog/de/2026-08-01-launch.md`
- Create: `src/content/public/blog/de/2026-07-15-beta-start.md`
- Create: `src/content/public/blog/en/2026-08-01-launch.md`

**Blog.tsx (Skizze — Artikel-Liste aus Markdown-Dateien):**
```typescript
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/icons/Icon';
import matter from 'gray-matter';

interface BlogPostMeta {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  author: string;
}

// Statische Liste (Build-Time generiert in Welle 7)
// In Welle 6: manuell kuratierte Liste
const posts: BlogPostMeta[] = [
  { slug: '2026-08-01-launch', title: 'WIRtschaft geht in die Beta!', date: '2026-08-01', excerpt: '...', author: 'Sebi Bm' },
  { slug: '2026-07-15-beta-start', title: 'Beta-Phase startet im August', date: '2026-07-15', excerpt: '...', author: 'Sebi Bm' },
];

export function Blog() {
  useEffect(() => {
    document.title = 'Blog — WIRtschaft';
  }, []);

  return (
    <article className="container mx-auto px-4 py-16 max-w-3xl">
      <h1 className="text-4xl font-brand font-bold mb-3">Blog</h1>
      <p className="text-lg text-on-surface/70 mb-12">
        Updates, Hintergründe und Geschichten aus der Region.
      </p>

      <div className="space-y-6">
        {posts.map((post) => (
          <Card key={post.slug}>
            <CardHeader>
              <div className="flex items-center gap-2 text-sm text-on-surface/60 mb-2">
                <Icon name="schedule" size={14} />
                <time dateTime={post.date}>{new Date(post.date).toLocaleDateString('de-DE')}</time>
                <span>•</span>
                <span>{post.author}</span>
              </div>
              <CardTitle>
                <Link to={`/blog/${post.slug}`} className="hover:text-primary">
                  {post.title}
                </Link>
              </CardTitle>
              <p className="text-on-surface/80 mt-2">{post.excerpt}</p>
            </CardHeader>
          </Card>
        ))}
      </div>
    </article>
  );
}
```

**BlogPost.tsx (Skizze — Markdown-Render mit Frontmatter):**
```typescript
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import matter from 'gray-matter';
import { Markdown } from '@/components/ui/Markdown';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';

export function BlogPost() {
  const { slug = '' } = useParams();
  const [frontmatter, setFrontmatter] = useState<any>(null);
  const [content, setContent] = useState<string>('');
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    // Versuche de zuerst, dann en
    fetch(`/content/blog/de/${slug}.md`)
      .then((r) => {
        if (!r.ok) throw new Error('Not found');
        return r.text();
      })
      .then((md) => {
        const parsed = matter(md);
        setFrontmatter(parsed.data);
        setContent(parsed.content);
        document.title = `${parsed.data.title} — WIRtschaft Blog`;
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  if (notFound) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-2xl text-center">
        <h1 className="text-2xl font-bold mb-4">Artikel nicht gefunden</h1>
        <Button asChild>
          <Link to="/blog">Zurück zum Blog</Link>
        </Button>
      </div>
    );
  }

  if (!frontmatter) return null;

  return (
    <article className="container mx-auto px-4 py-16 max-w-3xl">
      <Link to="/blog" className="text-sm text-on-surface/60 hover:text-primary flex items-center gap-1 mb-6">
        <Icon name="arrow_back" size={16} />
        Zurück zum Blog
      </Link>
      <header className="mb-8 pb-8 border-b border-surface-variant">
        <time className="text-sm text-on-surface/60">{new Date(frontmatter.date).toLocaleDateString('de-DE')}</time>
        <h1 className="text-4xl font-brand font-bold mt-2 mb-3">{frontmatter.title}</h1>
        <p className="text-on-surface/70">{frontmatter.excerpt}</p>
      </header>
      <Markdown content={content} />
    </article>
  );
}
```

**2026-08-01-launch.md (Beispiel):**
```markdown
---
title: WIRtschaft geht in die Beta!
date: 2026-08-01
author: Sebi Bm
excerpt: Nach 18 Monaten Entwicklung starten wir die geschlossene Beta in Mecklenburg-Vorpommern.
---

## Was bisher geschah

Im Oktober 2024 haben wir die erste Version von WIRtschaft veröffentlicht.
Seitdem haben wir über 1.200 kg Lebensmittel gerettet und 48.000 € direkt
an regionale Erzeuger ausgezahlt.

## Was die Beta bringt

- Multi-Producer-Cart
- Verifizierte Erzeuger-Profile
- Kommunen-Dashboard (Pilot: 2 Gemeinden)
- Push-Benachrichtigungen
```

**Tests:**
- Blog-Liste rendert mit Titel, Datum, Excerpt
- Klick auf Titel navigiert zu `/blog/:slug`
- BlogPost lädt Markdown + Frontmatter korrekt
- 404-Fallback für unbekannte Slugs
- Markdown wird mit Headings/Listen/Code-Blöcken gerendert

---

## Task 5: Community-Page (`/community`)

**Files:**
- Create: `src/pages/public/Community.tsx`
- Create: `src/content/public/community/config.json`

**Community.tsx (Skizze — Discord-Embed + Forum-Alternativen):**
```typescript
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';
import config from '@/content/public/community/config.json';

export function Community() {
  const { t } = useTranslation('public/community');

  useEffect(() => {
    document.title = 'Community — WIRtschaft';
  }, []);

  return (
    <article className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-brand font-bold mb-3">Community</h1>
      <p className="text-lg text-on-surface/70 mb-12">
        Tausch dich mit Erzeugern, Verbrauchern und Kommunen aus.
      </p>

      {/* Discord-Embed */}
      <Card className="mb-8">
        <CardContent className="p-0">
          <iframe
            src={`https://discord.com/widget?id=${config.discordServerId}&theme=light`}
            width="100%"
            height="500"
            allowTransparency={true}
            frameBorder="0"
            sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
            title="Discord Widget"
            className="rounded-lg"
          />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardContent className="pt-6">
            <Icon name="forum" size={32} className="text-primary mb-3" />
            <h2 className="text-xl font-semibold mb-2">Forum</h2>
            <p className="text-on-surface/70 mb-4">
              Ausführliche Diskussionen zu Anbau, Rezepten und Regionalpolitik.
            </p>
            <Button asChild variant="outline">
              <a href={config.forumUrl}>
                Forum öffnen
                <Icon name="open_in_new" size={16} className="ml-2" />
              </a>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <Icon name="event" size={32} className="text-primary mb-3" />
            <h2 className="text-xl font-semibold mb-2">Stammtische</h2>
            <p className="text-on-surface/70 mb-4">
              Monatliche Treffen in verschiedenen Städten — komm vorbei!
            </p>
            <Button asChild variant="outline">
              <a href={config.eventsUrl}>
                Termine ansehen
                <Icon name="open_in_new" size={16} className="ml-2" />
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>
    </article>
  );
}
```

**community/config.json:**
```json
{
  "discordServerId": "123456789012345678",
  "forumUrl": "https://forum.wirtschaft.de",
  "eventsUrl": "https://wirtschaft.de/events"
}
```

**Tests:**
- Discord-Embed rendert mit korrekter Server-ID
- Forum- und Events-Buttons verlinken extern
- Sandbox-Attribute korrekt (Sicherheit)

---

## Task 6: Status-Page (`/status`)

**Files:**
- Create: `src/pages/public/Status.tsx`
- Create: `src/app/api/status/route.ts` (Server-Route für Health-Check)
- Modify: `src/server.ts` (Route registrieren)

**Status.tsx (Skizze — Live-Health-Check):**
```typescript
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/icons/Icon';

interface ServiceStatus {
  name: string;
  status: 'operational' | 'degraded' | 'outage' | 'maintenance';
  latency?: number;
  message?: string;
}

const services = [
  { name: 'API', endpoint: '/api/status' },
  { name: 'Webapp', endpoint: '/' },
  { name: 'Datenbank', endpoint: '/api/status/db' },
  { name: 'Realtime (Socket.io)', endpoint: '/api/status/realtime' },
  { name: 'Email-Versand', endpoint: '/api/status/email' },
];

export function Status() {
  const [statuses, setStatuses] = useState<Record<string, ServiceStatus>>({});
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    document.title = 'Status — WIRtschaft';

    const check = async () => {
      const results: Record<string, ServiceStatus> = {};
      for (const svc of services) {
        const start = performance.now();
        try {
          const res = await fetch(svc.endpoint, { method: 'GET' });
          const latency = Math.round(performance.now() - start);
          results[svc.name] = {
            name: svc.name,
            status: res.ok ? 'operational' : 'degraded',
            latency,
          };
        } catch {
          results[svc.name] = { name: svc.name, status: 'outage' };
        }
      }
      setStatuses(results);
      setLastUpdate(new Date());
    };

    check();
    const interval = setInterval(check, 30000); // alle 30s
    return () => clearInterval(interval);
  }, []);

  return (
    <article className="container mx-auto px-4 py-16 max-w-3xl">
      <h1 className="text-4xl font-brand font-bold mb-3">System-Status</h1>
      <p className="text-on-surface/70 mb-2">
        Live-Übersicht aller Dienste.
      </p>
      <p className="text-sm text-on-surface/50 mb-12 flex items-center gap-1">
        <Icon name="schedule" size={14} />
        Letzte Aktualisierung: {lastUpdate.toLocaleTimeString('de-DE')}
      </p>

      <div className="space-y-3">
        {services.map((svc) => {
          const status = statuses[svc.name];
          return (
            <Card key={svc.name}>
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <StatusIcon status={status?.status} />
                  <span className="font-medium">{svc.name}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold">{getStatusLabel(status?.status)}</div>
                  {status?.latency && (
                    <div className="text-xs text-on-surface/60">{status.latency}ms</div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </article>
  );
}

function StatusIcon({ status }: { status?: ServiceStatus['status'] }) {
  if (status === 'operational') return <Icon name="check_circle" size={20} className="text-green-600" filled />;
  if (status === 'degraded') return <Icon name="warning" size={20} className="text-yellow-600" filled />;
  if (status === 'outage') return <Icon name="error" size={20} className="text-red-600" filled />;
  if (status === 'maintenance') return <Icon name="build" size={20} className="text-blue-600" />;
  return <Icon name="progress_activity" size={20} className="text-on-surface/40 animate-spin" />;
}

function getStatusLabel(status?: ServiceStatus['status']) {
  switch (status) {
    case 'operational': return 'Funktioniert';
    case 'degraded': return 'Eingeschränkt';
    case 'outage': return 'Ausgefallen';
    case 'maintenance': return 'Wartung';
    default: return 'Wird geprüft...';
  }
}
```

**GET /api/status/route.ts (Server-Route):**
```typescript
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ status: 'operational', timestamp: new Date().toISOString() });
}
```

**GET /api/status/db/route.ts:**
```typescript
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    await db.execute('SELECT 1');
    return NextResponse.json({ status: 'operational' });
  } catch (err) {
    return NextResponse.json({ status: 'outage', error: String(err) }, { status: 500 });
  }
}
```

**Tests:**
- 5 Services rendern mit Status-Icon
- Polling alle 30s
- Latency wird in ms angezeigt
- Fehlerhafte Services zeigen 'outage'

---

## Task 7: PWA-Settings (`/pwa-settings`)

**Files:**
- Create: `src/pages/public/PwaSettings.tsx`
- Create: `src/lib/pwa-settings.ts` (Cache-Management, Update-Trigger)
- Create: `src/components/public/PwaSettingRow.tsx`

**PwaSettings.tsx (Skizze — Client-only, Auth-Required):**
```typescript
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';
import { clearAppCache, checkForUpdate, applyUpdate } from '@/lib/pwa-settings';

export function PwaSettings() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [cacheSize, setCacheSize] = useState<number | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    document.title = 'PWA-Einstellungen — WIRtschaft';
    if (!isLoading && !user) {
      navigate('/signin?redirect=/pwa-settings');
    }
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      navigator.storage.estimate().then((est) => {
        setCacheSize(est.usage ? Math.round(est.usage / 1024 / 1024 * 100) / 100 : 0);
      });
    }
    checkForUpdate().then((hasUpdate) => setUpdateAvailable(hasUpdate));
  }, [user, isLoading, navigate]);

  if (isLoading || !user) return null;

  return (
    <article className="container mx-auto px-4 py-16 max-w-2xl">
      <h1 className="text-3xl font-brand font-bold mb-3">PWA-Einstellungen</h1>
      <p className="text-on-surface/70 mb-8">
        Verwalte Cache, Updates und Offline-Verhalten.
      </p>

      {updateAvailable && (
        <Card className="mb-4 border-2 border-primary">
          <CardContent className="p-4 flex items-center gap-3">
            <Icon name="system_update" size={24} className="text-primary" />
            <div className="flex-1">
              <div className="font-semibold">Update verfügbar</div>
              <div className="text-sm text-on-surface/70">Eine neue Version ist bereit.</div>
            </div>
            <Button onClick={applyUpdate}>Jetzt aktualisieren</Button>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        <PwaSettingRow
          icon="storage"
          title="Cache-Größe"
          description="Wie viel Speicher die App aktuell belegt."
          action={
            <span className="text-sm text-on-surface/70">
              {cacheSize !== null ? `${cacheSize} MB` : 'Wird ermittelt...'}
            </span>
          }
        />
        <PwaSettingRow
          icon="cleaning_services"
          title="Cache leeren"
          description="Alle lokalen Daten löschen (Log-out erfolgt automatisch)."
          action={
            <Button variant="outline" onClick={clearAppCache}>
              Leeren
            </Button>
          }
        />
        <PwaSettingRow
          icon="wifi_off"
          title="Offline-Verhalten"
          description="Konfiguriere, welche Seiten offline verfügbar sind."
          action={
            <Button asChild variant="outline">
              <a href="/help/offline">Hilfe</a>
            </Button>
          }
        />
        <PwaSettingRow
          icon="download"
          title="App installieren"
          description="WIRtschaft zu deinem Startbildschirm hinzufügen."
          action={
            <Button onClick={() => window.dispatchEvent(new Event('trigger-install-prompt'))}>
              Installieren
            </Button>
          }
        />
      </div>
    </article>
  );
}

function PwaSettingRow({ icon, title, description, action }: { icon: any; title: string; description: string; action: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-4">
        <Icon name={icon} size={24} className="text-primary" />
        <div className="flex-1">
          <div className="font-medium">{title}</div>
          <div className="text-sm text-on-surface/70">{description}</div>
        </div>
        {action}
      </CardContent>
    </Card>
  );
}
```

**pwa-settings.ts:**
```typescript
// Service-Worker-Update-Trigger
export async function checkForUpdate(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) return false;
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) return false;
  await reg.update();
  return !!reg.waiting;
}

export function applyUpdate() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.getRegistration().then((reg) => {
    reg?.waiting?.postMessage({ type: 'SKIP_WAITING' });
    window.location.reload();
  });
}

export async function clearAppCache() {
  if ('caches' in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  }
  localStorage.clear();
  sessionStorage.clear();
  window.location.href = '/signin';
}
```

**Tests:**
- Auth-Guard: Unauth-User wird zu `/signin` redirected
- Cache-Größe wird korrekt in MB angezeigt
- Update-Badge erscheint bei verfügbarer neuer Version
- "Cache leeren" löscht + redirected zu signin
- Install-Button triggert PWA-Install-Prompt

---

## Task 8: Help/Offline (`/help/offline`)

**Files:**
- Create: `src/pages/public/help/Offline.tsx`
- Create: `src/content/public/help/offline/de.md`
- Create: `src/content/public/help/offline/en.md`

**Offline.tsx (Skizze — Markdown + Cache-Clear-Button):**
```typescript
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';
import { Markdown } from '@/components/ui/Markdown';
import { clearAppCache } from '@/lib/pwa-settings';

export function HelpOffline() {
  const { i18n, t } = useTranslation('public/help/offline');
  const [content, setContent] = useState<string>('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    document.title = 'Offline-Hilfe — WIRtschaft';
    fetch(`/content/help/offline/${i18n.language}.md`)
      .then((r) => r.text())
      .then(setContent);

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [i18n.language]);

  return (
    <article className="container mx-auto px-4 py-16 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Icon name={isOnline ? 'wifi' : 'wifi_off'} size={32} className={isOnline ? 'text-green-600' : 'text-yellow-600'} />
        <h1 className="text-3xl font-brand font-bold">Offline-Hilfe</h1>
      </div>

      {!isOnline && (
        <Card className="mb-6 border-2 border-yellow-500 bg-yellow-50">
          <CardContent className="p-4 flex items-center gap-3">
            <Icon name="warning" size={24} className="text-yellow-600" />
            <div>
              <div className="font-semibold text-yellow-900">Du bist offline</div>
              <div className="text-sm text-yellow-800">
                Einige Funktionen sind eingeschränkt. WIRtschaft versucht, dich wieder zu verbinden.
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="prose prose-lg max-w-none">
        <Markdown content={content} />
      </div>

      <Card className="mt-8">
        <CardContent className="p-6">
          <h2 className="text-xl font-semibold mb-2">Probleme mit dem Cache?</h2>
          <p className="text-on-surface/70 mb-4">
            Wenn du Probleme mit gespeicherten Daten hast, kannst du den Cache leeren.
            Du wirst anschließend ausgeloggt.
          </p>
          <Button variant="outline" onClick={clearAppCache}>
            <Icon name="cleaning_services" size={20} className="mr-2" />
            Cache leeren
          </Button>
        </CardContent>
      </Card>
    </article>
  );
}
```

**offline/de.md:**
```markdown
# Offline mit WIRtschaft

WIRtschaft funktioniert auch ohne Internetverbindung — allerdings eingeschränkt.

## Was funktioniert offline?

- **Produkte ansehen**, die du zuvor besucht hast
- **Warenkorb ansehen** (noch nicht abgeschickte Bestellungen)
- **Bestellhistorie** der letzten 30 Tage
- **Dein Profil** und Konto-Einstellungen

## Was funktioniert NICHT offline?

- Neue Bestellungen aufgeben
- Aktuelle Verfügbarkeiten prüfen
- Nachrichten senden oder empfangen
- Push-Benachrichtigungen

## Wie werde ich wieder online?

Sobald dein Gerät wieder eine Verbindung hat, synchronisiert sich WIRtschaft
automatisch im Hintergrund. Du musst nichts tun.
```

**Tests:**
- Online-Status wird in Echtzeit angezeigt
- Markdown-Content wechselt mit i18n
- Cache-Clear-Button funktioniert
- Offline-Warnung erscheint nur wenn navigator.onLine === false

---

## Routing (`App.tsx`)

```typescript
import { About } from '@/pages/public/About';
import { Careers } from '@/pages/public/Careers';
import { Press } from '@/pages/public/Press';
import { Blog } from '@/pages/public/Blog';
import { BlogPost } from '@/pages/public/BlogPost';
import { Community } from '@/pages/public/Community';
import { Status } from '@/pages/public/Status';
import { PwaSettings } from '@/pages/public/PwaSettings';
import { HelpOffline } from '@/pages/public/help/Offline';

// In Router:
<Route path="/about" element={<About />} />
<Route path="/careers" element={<Careers />} />
<Route path="/press" element={<Press />} />
<Route path="/blog" element={<Blog />} />
<Route path="/blog/:slug" element={<BlogPost />} />
<Route path="/community" element={<Community />} />
<Route path="/status" element={<Status />} />
<Route path="/pwa-settings" element={<PwaSettings />} />           {/* Auth-Required (intern) */}
<Route path="/help/offline" element={<HelpOffline />} />
```

**Wichtig:** `/pwa-settings` ist im Footer verlinkt, hat aber internen Auth-Guard.
Beim Klick ohne Auth → redirect zu `/signin?redirect=/pwa-settings`. Das ist OK,
User-PWA-Settings ist sowieso nur sinnvoll mit Account.

Alternativ: Statt internen Auth-Guard nur als Authenticated-User-Settings —
aber das wäre dann eine Settings-Page, nicht Public. Hier ist es Public-Page
mit Auth-Check für sensible Operationen (Cache-Clear, Update-Apply).

## Definition of Done

- [ ] **8 Public-Pages** erreichbar: `/about`, `/careers`, `/press`, `/blog`, `/blog/:slug`, `/community`, `/status`, `/pwa-settings`, `/help/offline`
- [ ] **Markdown-driven**: alle statischen Pages nutzen `Markdown.tsx` Component
- [ ] **i18n** für alle Pages (de + en)
- [ ] **About-Page** hat Municipal-Section mit `id="municipal"` (Anchor für Landing-CTA)
- [ ] **Blog** mit Frontmatter-Parsing (gray-matter)
- [ ] **Status** mit Live-Polling (30s-Interval)
- [ ] **PWA-Settings** mit Auth-Guard + Cache-Management
- [ ] **SEO-Meta-Tags** per Page (document.title)
- [ ] **Material Symbols Rounded** für alle Icons
- [ ] **Tests**: ≥ 70% Coverage
- [ ] All Quality-Gates PASSED

## Notes

- Diese 8 Pages sind das Marketing/Trust-Fundament für die Beta-Phase — sie machen WIRtschaft "seriös" für Kommunen, Journalisten, Bewerber
- Content ist Markdown-basiert → Sebi kann ohne Deploy selbst editieren
- PWA-Settings ist die einzige Page mit Auth-Guard, weil sie Account-State beeinflusst
- Status-Page nutzt Live-Polling statt SSR, weil Realtime-Feedback wichtiger als First-Paint
- Blog kann später in Welle 7+ auf Markdown-Build-Time-Generation umgestellt werden (statische Generierung aus Git-Commits)
