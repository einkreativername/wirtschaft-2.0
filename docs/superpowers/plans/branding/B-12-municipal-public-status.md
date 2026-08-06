# Branding #B.12 — Public Municipal 48h-Offline-Status (Dorflife-Trust-Page)

## Goal

Die Dorflife-Marketing-Story "48h Offline-Garantie" wird **beweisbar**: Bürger und interessierte Kommunen sehen live, welche Pilot-Regionen den Status halten.

- Public Endpoint (kein Auth) listet alle ACTIVE Pilot-Regionen mit aggregiertem 48h-Status
- Public Webapp-Page `/dorflife/regions` rendert die Liste mit Trust-Badges
- Optional Detail-Seite `/dorflife/regions/:slug` mit Edge-Node-Detail

## Bestehend

- `edgeNodeService.getOfflineReport(pilotRegionId, thresholdHours)` — Liste Edge-Nodes > threshold, sortiert nach hoursSinceHeartbeat
- `pilotService` — Pilot-Region-CRUD, Status-Workflow
- `MunicipalDashboard` (intern) — nutzt `useOfflineReport` für 48h-Anzeige
- Dorflife-Content hat "48h Offline-Garantie" als Marketing-Sektion
- `GET /public/status` existiert für globalen System-Status (postgres/redis)
- Kein **public** Endpoint für Per-Region 48h-Status
- Keine **public** Webapp-Page dafür

## Was fehlt

1. **Server**: `GET /public/regions` (Liste) + `GET /public/regions/:slug` (Detail), kein Auth, rate-limited
2. **Webapp**: Public-Page `/dorflife/regions` mit Trust-Badges
3. **Tests**: Server e2e + Webapp render
4. **Doku**: Dorflife-Landing Link einfügen

## Implementation

### Server (`apps/server/src/modules/municipal/publicRegionService.ts`)

```ts
export type PublicRegionStatus = 'HEALTHY' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN';

export interface PublicRegionSummary {
  slug: string;
  name: string;
  state: string | null;
  population: number | null;
  offlineGuaranteeHours: number;
  edgeNodeCount: number;
  activeEdgeNodeCount: number;
  status: PublicRegionStatus;
  lastHeartbeatAt: string | null;
}

export async function listPublicRegions(): Promise<PublicRegionSummary[]> {
  // Nur ACTIVE pilotRegions
  // LEFT JOIN edgeNodes (active+not deleted), aggregiere:
  //   - edgeNodeCount, activeEdgeNodeCount
  //   - max(lastHeartbeatAt) als lastHeartbeatAt
  //   - status: HEALTHY wenn max(lastHeartbeatAt) < 30min,
  //             DEGRADED wenn 30min-48h,
  //             OFFLINE wenn > 48h ODER null
}

export async function getPublicRegion(slug: string): Promise<PublicRegionDetail> {
  // Wie listPublicRegions, plus Edge-Node-Liste (nur Namen + Status, keine PII)
}
```

### Server (`apps/server/src/routes/public.ts`)

```ts
publicRouter.get('/regions', rateLimitPublic, async (req, res) => {
  const regions = await listPublicRegions();
  res.json({ regions });
});

publicRouter.get('/regions/:slug', rateLimitPublic, async (req, res) => {
  const region = await getPublicRegion(req.params.slug);
  if (!region) return sendError(res, 404, 'Not found', 'NOT_FOUND');
  res.json({ region });
});
```

Mount in `app.ts` at `/public/*` (already exists for `/public/status`).

### Webapp (`apps/webapp/src/pages/dorflife/PublicRegionsPage.tsx`)

```tsx
export function PublicRegionsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['public-regions'],
    queryFn: () => api.public.regions(),
    staleTime: 60_000, // Cache 1min, Marketing-Page
  });

  // Grid: Region-Card mit:
  //   - Name, Bundesland, Population
  //   - Status-Badge: HEALTHY=green / DEGRADED=amber / OFFLINE=red / UNKNOWN=gray
  //   - "48h-Garantie" Pill
  //   - Letzter Heartbeat als relative time
  //   - "X/Y Edge-Nodes aktiv"
}
```

### Router

```tsx
<Route path="/dorflife/regions" element={<PublicRegionsPage />} />
```

### Dorflife-Landing Integration

Im Edge-Cloud-Section der Dorflife-Landing-Page einen CTA-Button "Aktive Regionen ansehen →" (linkt auf `/dorflife/regions`).

### Rate-Limit (reuse `rateLimitPublic`)

60 req/min/IP — schützt vor Scraping. Bestehende `express-rate-limit` infra nutzen.

## Acceptance

- [ ] `curl http://localhost:3001/public/regions` ohne Auth gibt Liste ACTIVE Pilot-Regionen zurück
- [ ] `curl http://localhost:3001/public/regions/:slug` ohne Auth gibt Detail (oder 404)
- [ ] Keine PII in Response (nur öffentliche Daten: Name, State, Population, Edge-Node-Counts, Heartbeat-Timestamps)
- [ ] Rate-Limit aktiv (61. Request in 1min → 429)
- [ ] Webapp-Page `/dorflife/regions` rendert Grid mit Status-Badges
- [ ] Dorflife-Landing hat Link auf die neue Page
- [ ] Server: vitest e2e tests grün (list, detail, 404, rate-limit)
- [ ] Webapp: vitest render test grün (loading, success, error states)
- [ ] Quality Gates: lint 0/0/0, typecheck grün

## Out-of-Scope

- Edge-Node-Filter nach Typ (LEAF/CLUSTER_HEAD/MUNICIPAL) — kann folgen
- Historical 48h-Trend (Zeitreihe) — braucht `edge_node_heartbeats`-Tabelle (Welle 12+)
- Public-API-Key für externe Konsumenten — später, sobald Use-Case da
- Detail-Map (Standorte der Nodes) — privacy, separater Schritt mit Einwilligung
