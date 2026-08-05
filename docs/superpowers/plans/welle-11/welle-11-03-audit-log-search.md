# Welle 11 Plan 03: Audit-Log-Search-UI

> **Status:** Draft
> **Aufwand:** 0.5 Tage
> **Spec:** 11-3 Operations

## Goal

Admin kann Audit-Log durchsuchen, filtern, paginieren und als CSV exportieren (DSGVO-Auskunft).

## Bestehend (Welle 10)

- `auditService.listAudit({ targetType, targetId, limit, offset })`
- Tabelle `audit_log` (id, targetType, targetId, action, actorId, payload, createdAt)

## Was fehlt

- Backend: erweiterte Filter (action, actorId, dateRange)
- Backend: CSV-Export-Endpoint
- Frontend: Admin-Page `/admin/audit-log` mit Filter-UI

## Backend-Erweiterung

### `auditService.listAudit(filters)`
```typescript
interface AuditFilters {
  targetType?: string;
  targetId?: number;
  action?: string;
  actorId?: number;
  fromDate?: Date;
  toDate?: Date;
  limit?: number;  // default 50, max 200
  offset?: number;
}
```

### `GET /admin/audit-log/export.csv`
Stream-Response mit allen gefilterten Einträgen (kein Limit, max 10k).

## Frontend

- Filter-Form: targetType, targetId, action, actorId, dateRange
- Tabelle: timestamp, actor (Email aus JOIN), action, targetType, targetId, payload-preview
- Pagination: Previous/Next + Page-Jump
- Export-Button: lädt CSV-Datei
- Realtime-Update via WebSocket (existiert, ggf. erweitern um `audit:new` Event)

## Acceptance

- [ ] Alle 5 Filter funktionieren (targetType, targetId, action, actorId, dateRange)
- [ ] CSV-Export mit korrekter Formatierung
- [ ] Pagination mit max 200/page
- [ ] Realtime-Update bei neuen Einträgen
- [ ] Performance: 1000+ Einträge in <500ms filterbar
- [ ] Tests grün
