# Welle 8 Plan 02: 1.0-Server auf Read-Only

> **Status:** Draft | **Aufwand:** 0.5 Tage

## Goal

1.0-WIRtschaft-Server in Read-Only-Modus setzen. Nur GET-Endpoints funktionieren, keine Login/Register/Order mehr.

## Steps

### 1. Supabase-Permissions

```sql
-- Revoke write-permissions for app-user on 1.0 tables
REVOKE INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public FROM wirtschaft_app_user;
-- Keep SELECT
GRANT SELECT ON ALL TABLES IN SCHEMA public TO wirtschaft_app_user;
```

### 2. Vercel-Maintenance-Banner

Im 1.0-Code:
```typescript
// src/middleware.ts (WIRtschaft 1.0)
export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/signin') || request.nextUrl.pathname.startsWith('/signup')) {
    return NextResponse.redirect(new URL('/maintenance', request.url));
  }
}
```

`/maintenance`-Page zeigt: "WIRtschaft 2.0 ist da! Bitte unter https://wirtschaft.knaux.eu neu anmelden."

### 3. Cron-Job für automatisches Drop nach 30 Tagen

```bash
# T+30 Tage: 1.0-Tabellen droppen
# scripts/cutover/drop-1to0-tables.sh
psql $SUPABASE_1_0_URL -c "DROP SCHEMA public CASCADE;"
```

## Tests

- 1.0 Login: 302 → /maintenance
- 1.0 GET /products: 200
- 1.0 POST /api/orders: 403 Forbidden
- Direct DB INSERT: Permission denied

## Rollback

Falls User-Issues auftauchen:
- Grant write-permissions zurück
- Login-Block aufheben (1.0 wieder voll funktional)
- 24h parallel-Betrieb

## Definition of Done

- [ ] DB-Permissions: nur SELECT
- [ ] 1.0-Login: redirect zu /maintenance
- [ ] 1.0-API: POST/PATCH/DELETE = 403
- [ ] 1.0-Read-Endpoints: weiterhin 200
- [ ] Cron-Job für automatisches Drop eingerichtet
- [ ] All Quality-Gates PASSED
