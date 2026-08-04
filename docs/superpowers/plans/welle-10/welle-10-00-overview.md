# Welle 10 Plan 00: Overview — Digital Dorflife User-Administration

> **Erstellt:** 2026-08-04 (RETRO-DOKUMENTATION)
> **Status:** ✅ DONE (2 Commits auf main)
> **Commits:** `f12bbb5d` (Welle 10.1) · `f8b2ea04` (Welle 10.2)
> **Aufwand:** ~2 Tage

> **Hinweis (RETRO):** Diese Welle wurde **nicht** spec-driven geplant — die
> Commits entstanden vor dem Plan. Diese Doku wurde nachträglich erstellt, um
> die Spec-driven-Workflow-Disziplin wieder herzustellen (siehe AGENTS.md).
> Künftige Wellen MÜSSEN Plan → Spec → Commit folgen.

## Ziel

Vervollständigung der User-Administration für die "Digital Dorflife" V2-Brand-Pivot:
- ADMIN-Rolle verwaltet alle User, Profile, Status-Workflows
- MUNICIPAL-Profile + Dorflife-Aura-Privacy-Settings werden UI-editierbar
- Append-only Audit-Log für alle Admin-Aktionen
- Edge-Cloud-Infrastruktur (Pilot-Regionen, Edge-Nodes) wird backend-trackbar

## Sub-Plans

| # | Plan | Inhalt | Status |
|---|------|--------|--------|
| 10-1 | User-Administration | Status-Workflow, Audit-Log, Pilot-Regionen, Edge-Nodes, Dorflife-Schema | ✅ DONE (`f12bbb5d`) |
| 10-2 | Profile + Aura | Municipal-Profile-Form, UserAura-Form (Aura-Toggle + Visibility) | ✅ DONE (`f8b2ea04`) |

## Architektur

### Neue DB-Tabellen (Migration 0022 — `apps/server/migrations/0022_dorflife_admin.sql`)

```sql
audit_log           — Append-only Audit-Log (id, targetType, targetId, action, actorId, payload, createdAt)
pilot_regions       — Pilot-Regionen (id, name, status PENDING|APPROVED|ACTIVE|ARCHIVED, contactEmail, ...)
edge_nodes          — Edge-Cloud-Registry (id, type LEAF|CLUSTER|MUNICIPAL, name, region, lastHeartbeatAt, status)
user_status_history — Status-Übergänge pro User (PENDING|ACTIVE|SUSPENDED|ARCHIVED)

-- Schema-Erweiterungen
users                      + dorflife_employee_id, dorflife_aura_enabled, dorflife_aura_visibility
municipal_profiles         + pilot_region_id, department, phone_office
```

### Neue Backend-Module

| Modul | Verantwortung |
|---|---|
| `modules/admin/auditService.ts` | `logAudit()` (append-only) + `listAudit()` (filter, paginate) |
| `modules/municipal/pilotService.ts` | Pilot-Region CRUD + Status-Workflow |
| `modules/municipal/edgeNodeService.ts` | Edge-Node CRUD + Heartbeat + `getOfflineReport()` |
| `modules/admin/adminService.updateUserAdmin` | Auto-Audit bei self-update |
| `modules/admin/adminService.setUserStatus` | Workflow PENDING/ACTIVE/SUSPENDED/ARCHIVED + Audit + History |
| `modules/municipal/municipalProfileService.ts` | get/ensure/update/softDelete (ZIP-Validation) |

### Neue Endpoints

```
POST  /admin/users/:id/status                — User-Status-Workflow
GET   /admin/audit-log                       — Audit-Log
GET   /municipal/kpi                         — echte Pilot + Edge-Node KPIs
GET   /municipal/pilot                       — eigene Pilot-Region
GET   /municipal/profile                     — eigenes Municipal-Profile
PATCH /municipal/profile                     — Profile bearbeiten
DELETE /municipal/profile                    — Soft-Delete
PATCH /users/me                              — akzeptiert jetzt dorflifeAuraEnabled,
                                                dorflifeAuraVisibility (OPT_IN|PUBLIC|PRIVATE),
                                                dorflifeEmployeeId
```

### Neue Webapp-Komponenten

| Komponente | Verantwortung |
|---|---|
| `components/admin/UserDetailDrawer.tsx` | User-Detail-Drawer (Role + Status + Audit-Trail) |
| `components/municipal/MunicipalProfileForm.tsx` | Municipal-Profile-Formular (Municipality, Code, District, State, Department, Contact, Phone-Office, Service-PLZ Add/Remove) |
| `components/branding/UserAuraForm.tsx` | Aura-Toggle + 3 Visibility-Modi (OPT_IN/PUBLIC/PRIVATE) + Employee-ID-Feld |

## Verification (Acceptance Criteria — alle erfüllt)

- [x] Migration 0022 idempotent
- [x] Audit-Log: jeder Admin-Status-Change erzeugt Eintrag
- [x] User-Status-Workflow: PENDING → ACTIVE → SUSPENDED → ARCHIVED (alle Übergänge)
- [x] Pilot-Region: alle 4 Status-Phasen (PENDING → APPROVED → ACTIVE → ARCHIVED)
- [x] Edge-Node Heartbeat + getOfflineReport
- [x] Municipal-Profile ZIP-Validation (5-stellig DE)
- [x] UserAura: 3 Visibility-Modi testbar
- [x] **Server:** 400/400 Tests grün
- [x] **Webapp:** 180/180 Tests grün
- [x] **Total:** 580/580 Tests grün

## Lessons Learned

1. **Spec vor Code:** Welle 10 wurde ohne vorherigen Plan committet. Das war ein
   Verstoß gegen die Spec-driven-Workflow. Folge-Wellen MÜSSEN erst Plan-File
   erstellen, dann implementieren.
2. **Pilot-Region vs. Pilot-Service:** `pilotService` und `edgeNodeService` wurden
   als separate Module angelegt — überlege für Welle 11, ob eine konsolidierte
   "Municipal-Infrastructure" das nicht sauberer abbildet.
3. **Aura-Visibility-Enum:** Drei Modi (OPT_IN/PUBLIC/PRIVATE) sind klar —
   aber das UI braucht erklärende Tooltips (TODO für Welle 11-UX).

## Test Results (verbatim aus Commits)

```
Welle 10.1 (f12bbb5d):
  Server: 400/400 (vorher 392, +8: auditService 4 + adminService status 2 + Pilot 2)
  Webapp: 169/169 (vorher 165, +4: UserDetailDrawer 2 + BetaSignups 2)
  Total:  569/569

Welle 10.2 (f8b2ea04):
  Server: 400/400 (vorher 400, +8: municipalProfileService 4 + UserAura PATCH 1 + Municipal-Profile-Route 3)
  Webapp: 180/180 (vorher 169, +11: UserAuraForm 5 + MunicipalProfileForm 6)
  Total:  580/580
```
