# Welle 11 Plan 01: Edge-Node-Health-Dashboard

> **Status:** Draft
> **Aufwand:** 1 Tag
> **Spec:** 11-1 Operations

## Goal

Live-Status der registrierten Edge-Nodes mit Uptime-Statistik, Heartbeat-Indikator und Filter nach Region + Type. Admin-View + Municipal-View (eigene Region).

## Bestehend (aus Welle 10)

- `edgeNodeService` mit `getAll()`, `getById()`, `register()`, `heartbeat()`, `getOfflineReport()`
- Tabelle `edge_nodes` (id, name, type, region, lastHeartbeatAt, status)

## Was fehlt

- **Backend:** `getHealthStatus()` mit Uptime-Aggregation
- **Backend:** `getHeartbeatHistory(nodeId, range)` für Time-Series
- **Frontend:** Admin-Page `/admin/edge-nodes` mit Tabelle + Charts
- **Frontend:** Municipal-Page `/municipal/edge-nodes` (eingeschränkt auf eigene Region)
- **Frontend:** Edge-Node-Detail-Page `/admin/edge-nodes/:id` mit Heartbeat-Graph

## Schema

Keine neuen Migrationen nötig. Aggregations-Queries auf `edge_nodes` + neue Spalte `last_health_check` (optional).

## Backend

### `edgeNodeService.getHealthStatus()`
```typescript
interface EdgeNodeHealth {
  id: number;
  name: string;
  type: 'LEAF' | 'CLUSTER' | 'MUNICIPAL';
  region: string;
  status: 'ONLINE' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN';
  lastHeartbeatAt: Date | null;
  uptime24h: number; // 0-1
  uptime7d: number;
  uptime30d: number;
  minutesSinceLastHeartbeat: number;
}
```

Berechnung:
- `ONLINE`: heartbeat < 5min alt
- `DEGRADED`: heartbeat 5-30min alt
- `OFFLINE`: heartbeat > 30min alt
- `UNKNOWN`: noch nie heartbeat

Uptime-Tracking: optional via `edge_node_heartbeats` Tabelle (low-freq writes, monatlich rotiert).

## Frontend

- Tabelle mit Sort nach Status/Name/Region
- Recharts-Sparkline für Uptime
- Auto-Refresh alle 30s (oder WebSocket wenn Status sich ändert)
- Farbcodierung: grün (ONLINE) / gelb (DEGRADED) / rot (OFFLINE) / grau (UNKNOWN)
- Admin-Button: "Heartbeat triggern" (POST /admin/edge-nodes/:id/heartbeat)

## Acceptance

- [ ] `getHealthStatus()` mit korrekter Status-Berechnung
- [ ] Uptime-Aggregation (mocked ohne heartbeats-Tabelle für 1.0)
- [ ] Admin-Page mit Filter (Region, Type, Status)
- [ ] Municipal-Page zeigt nur eigene Region
- [ ] Auto-Refresh 30s + manueller Refresh-Button
- [ ] Lighthouse-Score stabil
- [ ] Tests grün

## Out-of-Scope

- Echte Heartbeat-Aggregation (monatliche Snapshots) — Welle 12+
- Alerting (Slack/Email) bei OFFLINE > 1h — DevOps-Track
