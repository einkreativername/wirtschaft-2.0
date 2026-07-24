# Welle 7 Plan 00: Overview — MVP-Features missing from Launch

> **Erstellt:** 2026-07-24
> **Status:** Draft
> **Geschätzt:** 3-5 Tage

## Ziel

Welle 5+6 haben die Commerce-Infrastruktur (Cart, Stripe, Orders, Kanban, Groups) + Admin/Marketing gebaut. Für einen funktionierenden MVP-Launch fehlen noch:

| Feature | Status | Begründung |
|---------|--------|-----------|
| User-Profile bearbeiten | fehlt | Kein Avatar, kein Bio, kein Name-Edit |
| Produkt-Bewertungen | fehlt | Kein Vertrauen ohne Reviews |
| Favorite/Wunschliste | fehlt | UX für "später kaufen" |
| Order-Status-History | partial | PREPARING/READY haben keine Timestamps |
| Email-Benachrichtigungen | fehlt | Producer weiß nicht wann bestellt wird |
| User Avatar Upload | fehlt | Media-Library existiert (Welle 6-03), aber kein Upload-Endpoint |

## Sub-Plans

| # | Plan | Inhalt | Schätzung |
|---|------|--------|-----------|
| 7-01 | User-Profile | Avatar-Upload + Profile bearbeiten + `/me`-Seite | 1 Tag |
| 7-02 | Bewertungen | Reviews-Schema + CRUD + Aggregate-Ratings | 1 Tag |
| 7-03 | Favorites | wishlist/wishlist_items + Toggle-Endpoint + Herzen-UI | 0.5 Tage |
| 7-04 | Order-Status-History | order_status_history-Tabelle + Timeline befüllen | 0.5 Tage |
| 7-05 | Email-Benachrichtigungen | Nodemailer/Resend + Templates + Order-Trigger | 1 Tag |

## Architektur-Entscheidungen

### Review-Aggregation
Reviews werden auf `products`-Ebene gespeichert (nicht auf Group-Ebene). Aggregate (`avgRating`, `reviewCount`) werden in einer `product_ratings` View berechnet.

### Favorite vs. Wishlist
Terminologie: **"Favoriten"** (Gruppen speichern) + **"Wunschliste"** (Produkte speichern) — zwei separate Tabellen mit gemeinsamer API.

### Email vs. Push
Push läuft bereits (Welle 4-05). Email als Fallback für:
- Producer: Neue Bestellung eingegangen
- Consumer: Bestellung bestätigt / abholbereit / geliefert
- Beide: Zahlung fehlgeschlagen

## Deprecation-Hinweis

> Die alten Welle-7-Pläne (`welle-7-01-phase-a-users.md` etc.) sind **outdated** und beziehen sich auf eine DB-Migration von wirtschaft 1.0 (Prisma) → 2.0 (Drizzle). Diese ist im aktuellen Monorepo **nicht mehr relevant** — wirtschaft 2.0 startet frisch auf `wirtschaft2`-Schema.
