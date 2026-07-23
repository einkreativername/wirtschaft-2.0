# Welle 0 Plan 03: docker-compose (Postgres + Redis lokal)

> **Status:** Draft
> **Repo:** wirtschaft-server
> **Geschätzter Aufwand:** 1 Stunde

## Goal

Eine `docker-compose.yml` in `wirtschaft-server/`, die Postgres + Redis lokal startet, sodass Devs ohne Cloud-Connection mit der DB arbeiten können.

## Architecture

```
┌────────────────────────────────────────────────┐
│ wirtschaft-server (Node 22)                    │
│   - Express-API :3001                          │
│   - BullMQ-Workers (gleicher Prozess)          │
└────────┬─────────────────────┬─────────────────┘
         │                     │
         ▼                     ▼
   ┌──────────┐          ┌──────────┐
   │ Postgres │          │  Redis   │
   │   :5432  │          │  :6379   │
   │ (volume) │          │ (in-mem) │
   └──────────┘          └──────────┘
```

## Task 1: docker-compose.yml

**Files:**
- Create: `docker-compose.yml` (Repo-Root)
- Create: `docker-compose.override.yml.example` (für Dev-Overrides)
- Create: `scripts/db-reset.sh` (Helper)

**File:** `docker-compose.yml`

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    container_name: wirtschaft-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: wirtschaft
      POSTGRES_PASSWORD: wirtschaft
      POSTGRES_DB: wirtschaft_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./scripts/init-db.sql:/docker-entrypoint-initdb.d/01-init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U wirtschaft"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: wirtschaft-redis
    restart: unless-stopped
    command: redis-server --appendonly yes
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
  redis_data:
```

**File:** `scripts/init-db.sql`

```sql
-- Initial-DB-Setup für wirtschaft-server Dev
-- Läuft beim ersten Start von Postgres

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";

-- Schema für 2.0
CREATE SCHEMA IF NOT EXISTS wirtschaft2 AUTHORIZATION wirtschaft;
ALTER ROLE wirtschaft SET search_path TO wirtschaft2, public;
```

**File:** `scripts/db-reset.sh`

```bash
#!/usr/bin/env bash
# db-reset.sh — Setzt die lokale Dev-DB zurück

set -euo pipefail

echo "⚠️  ACHTUNG: Alle Daten in wirtschaft2-Schema werden gelöscht!"
read -p "Fortfahren? [y/N] " CONFIRM
if [[ "$CONFIRM" != "y" ]]; then exit 0; fi

docker compose exec postgres psql -U wirtschaft -d wirtschaft_dev -c "DROP SCHEMA IF EXISTS wirtschaft2 CASCADE; CREATE SCHEMA wirtschaft2 AUTHORIZATION wirtschaft;"

echo "✅ DB zurückgesetzt"
```

**File:** `.env.development`

```bash
# wirtschaft-server Dev-Environment
NODE_ENV=development
PORT=3001
DATABASE_URL=postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev?schema=wirtschaft2
REDIS_URL=redis://localhost:6379
JWT_SECRET=dev-secret-DO-NOT-USE-IN-PROD-replace-with-openssl-rand-base64-32
JWT_REFRESH_SECRET=dev-refresh-secret-DO-NOT-USE-IN-PROD
ENCRYPTION_KEY=dev-encryption-key-DO-NOT-USE-IN-PROD-base64
CORS_ORIGIN=http://localhost:5173
LOG_LEVEL=debug
```

## Verification Checklist

- [ ] `docker-compose up -d` startet Postgres + Redis ohne Fehler
- [ ] `docker-compose ps` zeigt beide Services als `healthy`
- [ ] `psql postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev` verbindet
- [ ] `\dn` zeigt `wirtschaft2`-Schema
- [ ] `redis-cli -h localhost ping` returns `PONG`
- [ ] `bash scripts/db-reset.sh` löscht + erstellt Schema

## Test

```bash
# 1. Start
docker-compose up -d
# 2. Wait for healthy
docker-compose ps
# 3. Verify Postgres
docker-compose exec postgres psql -U wirtschaft -d wirtschaft_dev -c "\dn"
# 4. Verify Redis
docker-compose exec redis redis-cli ping
# 5. Reset
bash scripts/db-reset.sh
# 6. Stop
docker-compose down
```

**Commit:** `chore(docker): add docker-compose for local postgres + redis`
