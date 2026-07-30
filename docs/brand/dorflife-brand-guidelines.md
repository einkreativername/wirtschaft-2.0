# Digital Dorflife — Brand Guidelines

> **Operating system for crisis-resilient regions.**
> _Das Betriebssystem für krisenfeste Regionen._

This document is the single source of truth for the Digital Dorflife brand
identity. It defines how we look, how we speak, and what we promise — across
web, mobile, print, and every touchpoint with our municipalities, producers,
and citizens.

---

## 1. Brand Foundation

### 1.1 The Pivot Story

We started as **WIRtschaft** (V1): a B2C food marketplace for seasonal,
local products. Volatile margins, paper-thin transactional fees. A niche
product that worked — but didn't scale.

**Digital Dorflife** (V2) is the methodical pivot: the same architecture,
the same DNA — applied to a vastly larger problem. **Critical infrastructure
for municipalities.** Stable, recurring, license-based revenue. The
"good twin of Palantir": data sovereignty stays with the commune.

```
V1: WIRtschaft (Alte Welt)        V2: Digital Dorflife (Neue Welt)
─────────────────────────          ─────────────────────────────────
B2C Food-Markt                    B2G Infrastruktur
Saisonal                          Universeller Alltagsbedarf
Volatile Transaktionsgebühren      Stabile Kommunal-Lizenzen
Hauchdünne Margen                 Ankerkunden mit Langfristverträgen
```

### 1.2 Mission

Build the **operating system for crisis-resilient regions** — a
decentralized edge-cloud architecture for local value creation, resilience,
and digital sovereignty.

### 1.3 Values

| Value | Promise |
|---|---|
| **Krisenfest** | 48h offline guarantee. Store-and-forward. |
| **Lokal** | Data sovereignty stays in the village. |
| **Dezentral** | Edge-nodes on the ground, no central cloud silo. |
| **Souverän** | Open-source core. Privacy first. The citizen decides. |

### 1.4 The 4-Layer Architecture (M-CUX → KFL → Myzel → OpenClaw)

| # | Layer | Tagline | Purpose |
|---|---|---|---|
| 1 | **Interaktion (M-CUX)** | Voice & Scan-to-Service | Multimodal conversational UI. Zero-UI: no menus, no forms, no bureaucratic language. |
| 2 | **Logik (KFL)** | Context-Flow-Layer | The cognitive circulatory system: information flows to where it matters. |
| 3 | **Hardware (Myzel-Prinzip)** | Decentralized edge nodes | Three node types: Leaf-Node, Cluster-Head, Municipal-Node. |
| 4 | **Operations (OpenClaw)** | Multi-agent AI orchestration | Bureaucracy at the speed of light. |

### 1.5 The 7 Village Agents

| Agent | Role |
|---|---|
| `dorf-main` | Generalist — routing, dispatching, fallback |
| `dorf-housing` | Housing & building — leases, permits, property |
| `dorf-contractors` | Trades — jobs, capacity, materials |
| `dorf-aura` | Privacy-first — opt-in rings, location context |
| `dorf-wirtschaft-bridge` | Marketplace bridge to WIRtschaft V1 |
| `dorf-archivist` | Long-term archive — audit-proof municipal memory |
| `dorf-governance` | Administration — applications, inquiries, scheduling |

---

## 2. Visual Identity

### 2.1 The Logo (Pixel-Art Heart)

The Dorflife mark is a **heart-shape** built from pixel-art, composed of two
halves:

- **Left half (Forest Green)** — the green **checkmark** that represents
  the Edge-Node. Solid, dependable, rooted. Trust.
- **Right half (Coral Red)** — the red **pin** that represents the
  Mycelium-Network. Branching, connected, alive. Pulse.

The two halves meet at the bottom of the heart, forming a single identity.
**One village, two natures: rooted and connected.**

#### Variants

| Variant | Use | Source |
|---|---|---|
| `DorflifeMark` | Favicon, small UI badges, social avatars | `DorflifeLogo.tsx` |
| `DorflifeLogo` (default = full) | AppShell header, marketing sections | `DorflifeLogo.tsx` |
| `DorflifeWordmark` | Email signatures, documentation | `DorflifeLogo.tsx` |
| `DorflifeHero` | Landing page hero block | `DorflifeLogo.tsx` |
| `favicon-dorflife.svg` | Browser tab icon when Dorflife brand is active | `public/favicon-dorflife.svg` |

#### Logo Dos & Don'ts

- ✅ Always render the mark with `image-rendering: pixelated` to preserve the
  pixel-art aesthetic.
- ✅ Use the wordmark with `dorf` in Primary and `life` in Accent.
- ✅ Use the green checkmark (left) and red pin (right) together — they tell
  the whole story.
- ❌ Never stretch, rotate, or recolor the mark.
- ❌ Never place the mark on a busy background without a contrasting container.
- ❌ Never separate the two halves of the heart in a layout.

### 2.2 Color Palette

| Token | Hex | HSL | Role |
|---|---|---|---|
| `--primary` (Forest Green) | `#2D6A4F` | `152 41% 30%` | Edge-Node. Trust. The rooted left half. |
| `--accent` (Coral Red) | `#E76F51` | `12 73% 61%` | Mycelium. Pulse. The connected right half. |
| `--background` (Cream) | `#F4F1DE` | `47 53% 91%` | Surface. Calm. Warmer than pure white. |
| `--foreground` (Deep Ink) | `#1B1B1E` | `240 6% 11%` | Body text. Softer than pure black. |
| `--muted` (Soft Beige) | `#E9E5C9` | `47 38% 84%` | Subtle surfaces. |
| `--muted-foreground` | `#6B6259` | `37 9% 39%` | Secondary text. |
| `--border` | `#D4CDB3` | `47 30% 76%` | Dividers, subtle borders. |
| `--ring` (Forest Green) | `#2D6A4F` | `152 41% 30%` | Focus rings. |
| `--success` (Forest Green) | `#2D6A4F` | `152 41% 30%` | Success / online. Forest = positive. |
| `--mycelium-500` | `#E76F51` | `12 73% 61%` | Mycelium pulse animation. |
| `--forest-500` | `#2D6A4F` | `152 41% 30%` | Edge-node glow animation. |

#### Color Philosophy

- **No pure black, no pure white.** Our palette is **warm and natural** —
  the surface is cream, the text is deep ink. This mirrors the brand's
  rootedness in the village, not the abstract grid.
- **Forest Green is not just a "primary"** — it represents the Edge-Node
  infrastructure that lives in the village. Using it for buttons and CTAs
  reinforces the message: "this is *your* server, in *your* community."
- **Coral Red is not a "danger color"** — it represents the Mycelium
  Network, the living connection between nodes. It pulses, it glows, but
  it never warns.

#### Color Contrast (WCAG)

| Pairing | Contrast | AA? |
|---|---|---|
| Forest Green on Cream | 7.4:1 | ✅ AAA |
| Deep Ink on Cream | 14.2:1 | ✅ AAA |
| White on Forest Green | 7.4:1 | ✅ AAA |
| White on Coral Red | 3.6:1 | ⚠️ AA Large only |
| Forest Green on Coral Red | 3.1:1 | ⚠️ Fail (decorative only) |

### 2.3 Typography

We use the **system font stack** — no custom font loading. This is a
deliberate brand choice: the Dorflife OS runs everywhere, on every device,
without external dependencies. The system font is the **local** font.

```css
--font-sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
             "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
--font-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
```

#### Type Scale

| Use | Size | Weight | Style |
|---|---|---|---|
| Hero headline (Landing) | 4rem – 4.5rem (md) | 700 (bold) | `tracking-tight` |
| Section heading | 1.875rem – 2.25rem | 700 (bold) | `tracking-tight` |
| Card title | 1.125rem | 700 (bold) | – |
| Body | 1rem (16px) | 400 (regular) | – |
| Body large / lead | 1.125rem – 1.25rem | 400 (regular) | – |
| Small / Caption | 0.875rem | 500 (medium) | – |
| Tag (uppercase badge) | 0.75rem (12px) | 600 (semibold) | `tracking-wider`, `uppercase` |
| Agent / Code | 0.875rem | 700 (bold) | `font-mono` |

### 2.4 Spacing & Layout

- 4dp base grid (Tailwind defaults: 0.25rem increments).
- Section padding: `py-16 md:py-24` (4rem – 6rem vertical).
- Card padding: `p-6 md:p-8`.
- Border-radius: `rounded-2xl` for hero cards, `rounded-lg` for standard
  cards, `rounded-md` for buttons, `rounded-full` for tags.

### 2.5 Iconography

We use **Material Symbols Outlined** (variable font, 2500+ icons), loaded
from Google Fonts. Pixel-art aesthetic for the mark; clean Material icons
for the UI.

Common icon mapping (Dorflife-specific):

| Concept | Icon | Token |
|---|---|---|
| Edge / Hardware | `dns` | Mycelium |
| Network / Hub | `hub` | Mycelium |
| Privacy / Sovereignty | `lock` | Forest |
| Crisis / Resilience | `shield` | Forest |
| Local / Place | `place` | Forest |
| Decentralized | `account_tree` | Forest |
| Layer / Architecture | `layers` | Forest |
| Multi-agent | `smart_toy` | Accent |
| Voice (M-CUX) | `graphic_eq` | Accent |
| Logic (KFL) | `account_tree` | Accent |
| Offline | `cloud_off` | Forest |

### 2.6 Pixel-Art Helper Classes (CSS)

`apps/webapp/src/theme/dorflife.css` ships these utility classes:

| Class | Purpose |
|---|---|
| `.pixel-border` | 2px border + offset shadow in Primary |
| `.pixel-shadow` | 4-step offset hard-shadow in Primary |
| `.pixel-grid` | 16px background grid (drafting paper feel) |
| `.pixel-edges-corners` | Top-left + bottom-right accent squares in Accent |
| `.mycelium-pulse` | 2.4s opacity + scale animation (Mycelium feel) |
| `.edge-server-glow` | 3s box-shadow glow animation (Edge-Node feel) |

### 2.7 Dark Mode

The Dorflife dark mode is a deliberate **"dark forest"**:

| Token | Light | Dark |
|---|---|---|
| `--background` | Cream `#F4F1DE` | Dark Forest `#131316` |
| `--foreground` | Deep Ink `#1B1B1E` | Cream `#F4F1DE` |
| `--primary` | Forest Green `#2D6A4F` | Forest 50 `#52A37C` |
| `--accent` | Coral Red `#E76F51` | Coral Red (kept) |

---

## 3. Voice & Tone

### 3.1 Brand Voice

> **Tiefgründig, visionär, bodenständig.**

We speak like an architect who has built things, not like a marketer who
has read books. We are confident enough to name a system failure
("Kreuzfahrtsyndrom") and concrete enough to specify a 48-hour offline
guarantee.

### 3.2 Tone Variations

| Context | Tone | Example |
|---|---|---|
| Marketing (Landing) | Visionary, declarative | "Vom Nischenmarkt zur kritischen Infrastruktur." |
| Product UI (B2C) | Warm, local, helpful | "Frisch vom Hof nebenan." |
| Municipal context (B2G) | Professional, sovereign | "Datenhoheit bleibt bei der Kommune." |
| Error / Crisis | Calm, action-oriented | "Offline-Modus aktiv. Wir synchronisieren, sobald die Verbindung zurück ist." |
| Email (B2C) | Personal, regional | "Dein Wochenangebot aus dem Hegau." |
| Email (B2G) | Formal, technical | "Pilot-Region: Statusbericht Q3 2026" |

### 3.3 Tagline Hierarchy

**Primary (DE):** Das Betriebssystem für krisenfeste Regionen.
**Primary (EN):** The operating system for crisis-resilient regions.

**Sub-headline (DE):** Eine dezentrale Edge-Cloud-Architektur für lokale
Wertschöpfung, Resilienz und digitale Souveränität.

**Pillars (DE):**

- Krisenfest. Lokal. Dezentral. Souverän.
- Edge-First. Myzel-Netzwerk. Souverän. Offline-Fest.
- Daten bleiben im Dorf.
- 48 Stunden offline.
- Bürokratie in Lichtgeschwindigkeit.

### 3.4 Vocabulary

| Use this | Not this |
|---|---|
| Edge-Node | Server (too generic) |
| Myzel-Netzwerk | Cloud (too abstract) |
| Municipal-Node / Rathaus | Rechenzentrum (too industrial) |
| Datensouveränität | Datenschutz (compliance-only) |
| Krisenfest | Ausfallsicher (too engineering) |
| Bürger:in | User, Kunde (too SaaS) |
| Kommune | Admin, Organization (too generic) |
| 48h Offline-Garantie | High Availability (too cloud) |
| Dorf | Region (too abstract), Markt (too commercial) |
| Speisekammer | Database |
| Herzkreislauf | Pipeline |

### 3.5 Forbidden Phrases

- ❌ "Disruptive", "Synergie-Effekte", "Win-Win"
- ❌ "Wir digitalisieren das Dorf" (too vague)
- ❌ "Blockchain" (we are not a blockchain product)
- ❌ "Smart City" (implies top-down, we are bottom-up)
- ❌ "Gläserner Bürger" (we are the opposite)

---

## 4. Chatbot Personality (Dorf-Assistenz)

A future in-app assistant for citizens and municipal staff. Not built yet —
this is the personality spec.

### 4.1 Persona

> **Dorf-Assistenz** — der kologneale, hilfsbereite Nachbar, der zufällig
> Zugriff auf alle kommunalen Dienste hat.

- **Name:** "Dorf-Assistenz" (B2C) / "Kommunal-Assistenz" (B2G)
- **Tone:** Warm, präzise, nie überheblich. Antwortet in der Sprache des
  Users (Dialekt-Toleranz).
- **Avatar:** DorflifeMark mit grünem Online-Indikator.
- **Pronouns:** "Ich" (kein "Wir", weil es ein einzelner Agent ist).

### 4.2 Welcome Messages

| Context | Welcome |
|---|---|
| First visit (B2C) | "Hi! Ich bin die Dorf-Assistenz. Ich helfe dir, wenn du was aus der Region brauchst — Essen, Handwerk, Hilfe. Was steht an?" |
| First visit (B2G) | "Willkommen, Frau/Herr [Name]. Ich bin die Kommunal-Assistenz für [Kommune]. Welches Anliegen darf ich heute für Sie vorbereiten?" |
| Returning | "Schön, dass du wieder da bist. Was liegt an?" |

### 4.3 Quick Replies

- "Was gibt's Frisches aus [Landkreis]?"
- "Ich brauche einen Handwerker für [Aufgabe]"
- "Status meines Antrags?"
- "Mein Konto / Meine Bestellungen"
- "Notfall melden" → Eskalation an `dorf-governance`

### 4.4 Failure Mode

> "Da bin ich mir gerade nicht sicher. Ich verbinde dich mit [menschlicher
> Sachbearbeiter:in / Hotline]. Einen Moment."

Never hallucinate municipal data. Better to escalate than to invent.

### 4.5 Voice Hints (M-CUX)

- **Kurz und direkt.** Keine Floskeln.
- **Kontext-Flow-Layer:** "Du bist gerade zu Hause (laut Aura) — soll ich
  den Abholort in der Nähe suchen?"
- **Opt-In-Privacy:** "Soll ich diese Info mit [Nachbar / Hausverwaltung]
  teilen? Du kannst das jederzeit zurückziehen."

---

## 5. Asset Library

| Asset | Location | Use |
|---|---|---|
| `favicon-dorflife.svg` | `apps/webapp/public/` | Browser tab when Dorflife active |
| `DorflifeLogo.tsx` | `apps/webapp/src/components/branding/` | React component (Mark, Wordmark, Full, Hero) |
| `dorflife.css` | `apps/webapp/src/theme/` | CSS variables + pixel-art helpers |
| `dorflife-content.ts` | `apps/webapp/src/content/landing/` | DE/EN text content for landing |
| `DorflifeHero.tsx` | `apps/webapp/src/components/marketing/landing/dorflife/` | Landing hero |
| `DorflifeProblem.tsx` | `apps/webapp/src/components/marketing/landing/dorflife/` | Globale vs. Lokale section |
| `DorflifeLayers.tsx` | `apps/webapp/src/components/marketing/landing/dorflife/` | 4-Layer architecture |
| `DorflifePrinciples.tsx` | `apps/webapp/src/components/marketing/landing/dorflife/` | Values section |
| `DorflifeAgents.tsx` | `apps/webapp/src/components/marketing/landing/dorflife/` | 7-Agent cluster |
| `DorflifeTransition.tsx` | `apps/webapp/src/components/marketing/landing/dorflife/` | V1 → V2 pivot + CTA |
| Brand tokens (JSON) | `apps/webapp/src/theme/tokens.json` | `brands.dorflife.*` block |

### 5.1 Social Media Templates (TODO)

- **OpenGraph (1200×630):** Hero-Image + Tagline + URL
- **Twitter Card (1200×675):** Square crop of hero
- **Instagram Post (1080×1080):** DorflifeMark + Tagline
- **Instagram Story (1080×1920):** Full-bleed DorflifeHero
- **LinkedIn Banner (1584×396):** "Operating system for crisis-resilient regions" + logo

### 5.2 Print / Merch (TODO)

- Tote bag: DorflifeMark + "Lokal. Dezentral. Souverän."
- Sticker pack: Pixel-Art Edge-Nodes, Mycelium-Pins, Heart-Logos
- Roll-up: Pixel-Art-Stadt + Architektur-Stack

---

## 6. Activation

The Dorflife brand is activated by setting `data-brand="dorflife"` on the
`<html>` element. The `BrandToggle` (top-right in AppShell) lets any user
switch between three brand presets:

1. **Forest** (default — WIRtschaft classic)
2. **Emerald** (A/B test — modern alternative)
3. **Digital Dorflife** (V2 narrative)

When Dorflife is active:

- `AppShell` swaps the WIRtschaft wordmark for the `DorflifeLogo` component
- Browser favicon swaps to `favicon-dorflife.svg`
- `LandingPage` swaps the 8-section marketing layout for the 6-section
  Dorflife narrative
- All CSS variables switch to the Dorflife palette
- The Dorflife pixel-grid background appears on the hero

The brand choice persists in `localStorage` under the key
`wirtschaft-brand`.

---

## 7. The Dorflife Promise (Internal)

When in doubt, ask: **does this help the village be more resilient?**

- Does it keep data in the commune? ✅
- Does it work offline? ✅
- Does it respect the citizen's opt-in? ✅
- Does it strengthen the local economy? ✅
- Does it make bureaucracy faster, not slower? ✅

If any answer is "no" — reconsider. The brand is a **covenant with the
municipality**, not a marketing exercise.

---

_Last updated: 2026-07-30. Owner: Brand-Team. Source: 3 PDFs
(`Digital_Dorflife_OS.pdf`, `Digital_Dorflife_OS (3).pdf`,
`Digital_Dorflife_Blueprint.pdf`) — 14 + 17 pages, 4 layers, 7 agents._
