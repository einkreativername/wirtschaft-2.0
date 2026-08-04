# Welle 10 Spec — Digital Dorflife User-Administration

> **Status:** ✅ COMPLETE
> **Erstellt (RETRO):** 2026-08-04
> **Commits:** `f12bbb5d` · `f8b2ea04`

## Scope (was implemented)

Verwaltung der Digital-Dorflife-Brand-Pivot-Erweiterung des User-Systems:

### 1. User-Status-Workflow (Welle 10.1)

- Status-Enum: `PENDING | ACTIVE | SUSPENDED | ARCHIVED`
- Admin kann Status setzen mit optionalem Grund
- Bei Status-Change: Eintrag in `user_status_history` + `audit_log`
- IDOR-safe: nur ADMIN kann Status ändern

### 2. Audit-Log (Welle 10.1)

- Append-only (kein UPDATE/DELETE auf `audit_log`)
- Erfasst: Admin-Aktionen (Status-Change, User-Update, Pilot-Region-Update, Edge-Node-Update)
- Felder: `targetType`, `targetId`, `action`, `actorId`, `payload`, `createdAt`
- Endpoint: `GET /admin/audit-log?targetType=...&targetId=...&limit=...&offset=...`

### 3. Pilot-Regionen (Welle 10.1)

- Kommunen können sich als Pilot-Region registrieren
- Status-Workflow: `PENDING → APPROVED → ACTIVE → ARCHIVED`
- Admin verwaltet; Municipal-User sieht eigene Pilot-Region
- KPI-Endpoint: `GET /municipal/kpi` (echte Counts statt Mock)

### 4. Edge-Nodes (Welle 10.1)

- Edge-Cloud-Registry (LEAF | CLUSTER | MUNICIPAL)
- Heartbeat-Mechanismus (`lastHeartbeatAt`)
- Offline-Detection via `getOfflineReport()`
- Vorbereitung für späteres Leaf-Server-Deployment

### 5. Dorflife-Aura-Privacy (Welle 10.1 + 10.2)

- 3 Visibility-Modi: `OPT_IN` (default), `PUBLIC`, `PRIVATE`
- `dorflife_aura_enabled` Toggle
- `dorflife_employee_id` für MUNICIPAL-Rolle
- UI in `UserAuraForm` (Profile-Page)

### 6. Municipal-Profile (Welle 10.2)

- Vollständiges Formular: Municipality, Code, District, State, Department, Contact, Phone-Office
- Service-PLZ: dynamische Add/Remove-Liste
- ZIP-Validation (5-stellig, DE)
- Soft-Delete via `deletedAt`
- UI in `MunicipalProfileForm` (Dorflife-Municipal-View)

## Non-Goals (was NOT done)

- **Welle 11+:** Pilot-Region-Email-Benachrichtigungen
- **Welle 11+:** Edge-Node-Health-Status-UI (Dashboard)
- **Welle 11+:** Audit-Log-Search-UI
- **Welle 11+:** Multi-Tenant-Isolation (Edge-Nodes-Region-Scoping)

## Acceptance (alle erfüllt)

- [x] Migration 0022 idempotent
- [x] Admin-Endpoints testbar (Status, Audit, Pilot, Edge)
- [x] Municipal-Profile CRUD mit ZIP-Validation
- [x] UserAura: 3 Visibility-Modi speicherbar
- [x] 580/580 Tests grün (server 400 + webapp 180)

## Siehe auch

- Plan-File: `docs/superpowers/plans/welle-10/welle-10-00-overview.md`
- Migration: `apps/server/migrations/0022_dorflife_admin.sql`
- Backlog-Addendum: `docs/superpowers/issues/backlog-addendum.md` (Welle-Branding)
