# WIRtschaft 2.0 — DB-Migration-Strategy

> **Created:** 2026-07-23
> **Status:** Active

## Übersicht

WIRtschaft 2.0 nutzt **eigene SQL-Migrations** (kein Drizzle-Migrations-Generator), weil:
- Volle SQL-Kontrolle (Postgres-spezifische Features wie `JSONB`, `pg_trgm`, `uuid-ossp`)
- Idempotent: `migrate.ts` prüft `__migrations`-Tabelle
- Keine Drizzle-Version-Drift zwischen Schema-Definition und Migration

## Commands

| Command | Was | Wann |
|---------|-----|------|
| `pnpm --filter @wirtschaft/server db:migrate` | Führt pending Migrations aus (idempotent) | **Production-Deploy**, CI, Dev-Setup |
| `pnpm --filter @wirtschaft/server db:reset` | Droppt Schema, führt alle Migrations neu aus | **Dev-Only**, wenn DB-State corrupted |
| `pnpm --filter @wirtschaft/server db:generate` | Drizzle-Generator (für Drizzle-Schema → JSON) | Helper, normalerweise nicht benötigt |
| `pnpm --filter @wirtschaft/server db:studio` | Drizzle-Studio (DB-Inspector) | Dev-Debugging |

## Workflow

### Neue Migration erstellen

1. Datei erstellen: `apps/server/migrations/0008_my_new_feature.sql`
2. **Idempotent schreiben** mit `IF NOT EXISTS`:
   ```sql
   CREATE TABLE IF NOT EXISTS new_feature (
     id BIGSERIAL PRIMARY KEY,
     ...
   );
   
   CREATE INDEX IF NOT EXISTS idx_new_feature_user_id ON new_feature(user_id);
   ```
3. Lokal testen: `pnpm db:reset` (droppt + re-runs alle Migrations)
4. Auf Production deployen: `pnpm db:migrate` (idempotent, skipped bereits applied)
5. Commit + Push

### Production-Deployment

```bash
# 1. Deploy neuer Code
git pull && pnpm install && pnpm build

# 2. Migration ausführen (idempotent, skip applied)
DATABASE_URL=... pnpm db:migrate

# 3. Server starten
pnpm start
```

`migrate.ts` ist **atomar pro Migration** (BEGIN/COMMIT/ROLLBACK). Wenn eine Migration fehlschlägt, wird sie zurückgerollt und der Server startet nicht.

### Notfall: Migration-Rollback

Aktuell **kein automatisches Rollback** implementiert. Bei fehlerhaften Migrations:

1. Schreibe `0009_rollback_my_feature.sql` (manuell, mit `DROP TABLE` etc.)
2. Oder: `pnpm db:reset` (nur Dev) — droppt alles, neu aufsetzen
3. Production-Rollback: manuell via psql + Restore-Backup

## Tracking-Tabelle

`migrate.ts` erstellt automatisch:

```sql
CREATE TABLE IF NOT EXISTS __migrations (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
)
```

Beispiel-Status:
```sql
SELECT * FROM __migrations ORDER BY applied_at;
--  1 | 0001_users.sql                          | 2026-01-15
--  2 | 0002_refresh_tokens.sql                 | 2026-01-15
--  3 | 0003_producer_profiles.sql              | 2026-01-20
--  4 | 0004_consumer_profiles.sql              | 2026-01-20
--  5 | 0005_municipal_profiles.sql             | 2026-01-20
--  6 | 0006_groups_and_memberships.sql         | 2026-02-01
--  7 | 0007_products_offers.sql                | 2026-02-15
```

## Backups (Production)

Wichtig: Vor jeder Production-Migration, **Postgres-Snapshot** erstellen:

```bash
# Railway
railway db backup create --service postgres

# Oder via psql
pg_dump -Fc wirtschaft_prod > backup-$(date +%Y%m%d-%H%M).dump
```

## Migrations-Datei-Konventionen

- **Naming**: `NNNN_description.sql` (z.B. `0008_add_orders_table.sql`)
- **Inhalt**: idempotente SQL-Statements (`IF NOT EXISTS`, `IF EXISTS`)
- **Schema**: `SET search_path TO wirtschaft2, public;` am Anfang
- **Reihenfolge**: alphabetisch (durch `readdir().sort()` enforced)
- **Niemals editieren**: einmal applied, nicht mehr ändern (sonst DB-Drift)
