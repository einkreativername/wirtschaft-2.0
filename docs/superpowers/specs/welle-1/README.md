# Welle 1 Spec: Foundation

> **Status:** Draft
> **Dauer:** 1 Woche (5-7 Werktage)
> **Ziel:** Alle technischen Foundation-Buckets aus Lexiclaw-Transfer-Kit sind in wirtschaft-server integriert, getestet, und bereit für Welle 2 (Domain-Module).

## Voraussetzungen

- [ ] Welle 0 komplett (Repos, CI, docker-compose, .env, Railway/Vercel-Config)
- [ ] Welle 0 Pläne 01-05 committed
- [ ] `docker-compose up -d` läuft (Postgres + Redis)
- [ ] DATABASE_URL in .env gesetzt
- [ ] `npm run dev:setup` funktioniert

## Scope

Diese Welle integriert die 7 Foundation-Buckets aus dem Lexiclaw-Transfer-Kit. **Kein Domain-Code, keine API-Routes mit Business-Logik** — nur Foundation, die Domain-Code ermöglicht.

| Bucket | Quelle (Lexiclaw) | Plan | Aufwand |
|---|---|---|---|
| 02: DB (Drizzle + Soft-Delete + Migrations) | `lexiclaw/docs/digitaldorf-transfer/02-db/` | `welle-1-01-db.md` | 2 Tage |
| 09: Crypto (AES-256-GCM) | `lexiclaw/docs/digitaldorf-transfer/09-crypto/` | `welle-1-02-crypto.md` | 0.5 Tage |
| 01: Auth (JWT + Refresh + OAuth + Service-Token) | `lexiclaw/docs/digitaldorf-transfer/01-auth/` | `welle-1-03-auth.md` | 2 Tage |
| 06: API-Helpers (Zod, sendError, requestId, rate-limit) | `lexiclaw/docs/digitaldorf-transfer/06-api-helpers/` | `welle-1-04-api-helpers.md` | 1 Tag |
| 03: Workers (BullMQ + Graceful-Shutdown + CAS) | `lexiclaw/docs/digitaldorf-transfer/03-workers/` | `welle-1-05-workers.md` | 0.5 Tage |
| 04: Cache (Redis + PubSub) | `lexiclaw/docs/digitaldorf-transfer/04-cache/` | `welle-1-06-cache.md` | 0.5 Tage |
| 05: Uploads (Magic-Bytes + EXIF) | `lexiclaw/docs/digitaldorf-transfer/05-uploads/` | `welle-1-07-uploads.md` | 0.5 Tage |

**Total: ~7 Werktage** (passt zu 1 Woche mit etwas Puffer)

## Architektur

```
wirtschaft-server/
├── src/
│   ├── index.ts                    # HTTP + Worker starten
│   ├── app.ts                      # Express-App, Middleware-Pipeline
│   ├── db/
│   │   ├── client.ts               # Drizzle-Connection (Bucket 02)
│   │   ├── schema.ts               # Tabellen-Definitionen
│   │   ├── softDelete.ts           # whereActive() (Bucket 02)
│   │   └── migrate.ts              # Drizzle-Migrations-Runner
│   ├── lib/
│   │   ├── auth.ts                 # JWT + Refresh + Service-Token (Bucket 01)
│   │   ├── crypto.ts               # AES-256-GCM (Bucket 09)
│   │   ├── redis.ts                # ioredis-Client (Bucket 04)
│   │   ├── queues.ts               # BullMQ-Registry (Bucket 03)
│   │   ├── notify.ts               # Outbound-Notify-Helper (Bucket 03)
│   │   ├── upload.ts               # Magic-Bytes (Bucket 05)
│   │   ├── error.ts                # sendError, ErrorCode
│   │   └── logger.ts               # pino
│   ├── middleware/
│   │   ├── requestId.ts            # Bucket 06
│   │   ├── auth.ts                 # JWT-Verify-Middleware
│   │   ├── validate.ts             # Zod-strict
│   │   ├── rateLimiter.ts          # Bucket 06
│   │   ├── error.ts                # Zentraler Error-Handler
│   │   └── metrics.ts              # prom-client /metrics
│   ├── routes/                     # (leer in Welle 1, kommt Welle 2)
│   ├── workers/                    # (leer in Welle 1, kommt Welle 2+3)
│   ├── realtime/                   # (leer in Welle 1, kommt Welle 3)
│   └── __tests__/                  # Tests pro Bucket
└── migrations/                     # SQL-Migrationen (Welle 1: nur users + refresh_tokens)
```

## Tech Stack (pro Bucket)

### Bucket 02: DB
- `drizzle-orm@^0.45`
- `drizzle-kit@^0.30`
- `pg@^8`
- `@types/pg`
- `drizzle-zod` (optional, für Zod-Integration mit Drizzle)

### Bucket 09: Crypto
- Built-in `node:crypto` (kein extra Package)

### Bucket 01: Auth
- `jsonwebtoken@^9`
- `bcryptjs@^2.4`
- `@types/jsonwebtoken`
- `cookie-parser@^1.4`
- `@types/cookie-parser`
- `google-auth-library@^10` (für OAuth-Verify)

### Bucket 06: API-Helpers
- `zod@^3.25`
- `express-rate-limit@^7`
- `prom-client@^15`
- `pino@^10`
- `pino-http@^11`

### Bucket 03: Workers
- `bullmq@^5.26`
- (nutzt `ioredis` aus Bucket 04)

### Bucket 04: Cache
- `ioredis@^5.4`

### Bucket 05: Uploads
- `multer@^1.4`
- `@types/multer`
- `file-type@^21.3`
- `sharp@^0.34`

## Definition of Done

- [ ] Alle 7 Buckets haben Library-Setup
- [ ] Alle 7 Buckets haben mindestens 1 Unit-Test pro Library
- [ ] `npm run typecheck` PASSED
- [ ] `npm run lint` PASSED
- [ ] `npm test` PASSED (Coverage ≥ 70% global, ≥ 90% Auth-spezifisch)
- [ ] docker-compose läuft, Migrations erfolgreich
- [ ] `GET /health` returns 200
- [ ] `GET /metrics` returns Prometheus-Format
- [ ] `POST /auth/register` (manuell getestet) erstellt User
- [ ] `POST /auth/login` returns JWT
- [ ] `POST /auth/refresh` rotiert Refresh-Token
- [ ] `GET /auth/me` mit Bearer-Token returns User-Info
- [ ] JWT-Verifikation schlägt bei falschem Token fehl (401)
- [ ] BullMQ-Worker registriert Test-Job und führt aus
- [ ] Redis-Cache setzt/gets/invalidates
- [ ] Upload-Endpoint akzeptiert JPG, rejected EXE

## Was NICHT in Welle 1

- ❌ Domain-Module (user, catalog, pickup, geo, order) — kommen in Welle 2
- ❌ Stripe-Integration — kommt in Welle 2 (Order-Modul)
- ❌ Map-Integration — kommt in Welle 5
- ❌ Webapp-Shell — kommt in Welle 4
- ❌ Frontend-Pages — kommen in Welle 4-6
- ❌ Realtime (Socket.io) — kommt in Welle 3
- ❌ AI-Bot / Push — bewusst weggelassen (ADR-0005, 0006)

## Risiken

| Risiko | Mitigation |
|---|---|
| Lexiclaw-Snippets nicht 1:1 kopierbar | Snippet-Review + Anpassung in jedem Plan dokumentiert |
| Drizzle-Migrationen vs. Prisma-1.0-Schema-Konflikte | Separate Schemas (`wirtschaft2` vs. `public`), Phase A read-only |
| BullMQ + Redis-Connection-Leaks | Graceful-Shutdown-Pattern (Plan 05) |
| JWT-Secret-Rotation nicht getestet | Multi-Secret-Lookup in Test (Plan 03) |
| OAuth-Google-Flow komplex | Mock-basierter Test, real-Flow in Staging testen |
| File-Upload-Magic-Bytes zu streng | Test mit echten JPGs + PNGs + EXIF-Beispiel |

## Pläne in dieser Welle

| Plan | Bucket | Aufwand |
|---|---|---|
| `welle-1-01-db.md` | 02 DB (Drizzle) | 2 Tage |
| `welle-1-02-crypto.md` | 09 Crypto | 0.5 Tage |
| `welle-1-03-auth.md` | 01 Auth (JWT+Refresh+OAuth+Service-Token) | 2 Tage |
| `welle-1-04-api-helpers.md` | 06 API-Helpers | 1 Tag |
| `welle-1-05-workers.md` | 03 Workers (BullMQ) | 0.5 Tage |
| `welle-1-06-cache.md` | 04 Cache (Redis + PubSub) | 0.5 Tage |
| `welle-1-07-uploads.md` | 05 Uploads (Magic-Bytes) | 0.5 Tage |

## Reihenfolge der Ausführung

**Reihenfolge ist KRITISCH** — Buckets bauen aufeinander auf:

1. **Plan 01 (DB)** zuerst — alles andere braucht DB-Connection
2. **Plan 02 (Crypto)** zweitens — Auth braucht Crypto für Token-Hashing
3. **Plan 03 (Auth)** drittens — hängt von 01+02 ab
4. **Plan 04 (API-Helpers)** viertens — Auth-Routes nutzen die Helpers
5. **Plan 05 (Workers)** fünftens — hängt von 01+04 ab
6. **Plan 06 (Cache)** sechstens — hängt von 04 ab
7. **Plan 07 (Uploads)** siebtens — unabhängig, kann auch parallel zu 05/06

## Test-Strategie

Pro Bucket:
- **Unit-Tests** (vitest, in `__tests__/`) — Library-Funktionen isoliert testen
- **Integration-Tests** (supertest, in `tests/`) — Endpoint + DB + Redis zusammen
- **Coverage-Ziel pro Bucket**:
  - Auth: ≥ 90% (siehe ADR-0009)
  - Crypto: ≥ 85%
  - DB: ≥ 80% (Schema-Definition + Migrations)
  - API-Helpers: ≥ 85%
  - Workers: ≥ 80%
  - Cache: ≥ 80%
  - Uploads: ≥ 80%
