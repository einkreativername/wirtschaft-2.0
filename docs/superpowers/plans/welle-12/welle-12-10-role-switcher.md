# Welle 12 Plan 10: Role-Switcher in AppShell (Multi-Role-Support)

> **Erstellt:** 2026-08-13
> **Status:** Plan
> **Geschätzt:** 1 Tag
> **Spec-driven:** Multi-Role-Support (PR #19, 2026-08-07)

## Ziel

User mit mehreren Rollen (z.B. Sebi selbst: ADMIN+CONSUMER+PRODUCER+MUNICIPAL) können im UI die **aktive Rolle** wechseln, um die richtige View / Navigation zu sehen. Backend hat schon `roles[]` array (PR #19), aber das Frontend nutzt nur `role[0]` (primary).

## Status quo

Aus `apps/webapp/src/lib/auth-context.tsx`:
```ts
role: string; // primary role (roles[0]) — für Backward-Compat
roles: string[]; // alle Rollen
```

Aus `apps/webapp/src/lib/RoleGuard.tsx`:
```ts
<RoleGuard roles={['MUNICIPAL', 'ADMIN']}>
  <MunicipalDashboard />
</RoleGuard>
```

`RoleGuard` checkt: user.role === required. Das ist primary-only, also ein User mit `roles=[ADMIN, MUNICIPAL]` und `role='ADMIN'` MUSS die primary-role `ADMIN` haben, um die Municipal-Section zu sehen. Das ist unintuitiv.

Aus `AuthContext.hasRole` (Zeile 24):
```ts
export function hasRole(user, role) {
  if (user.roles && user.roles.length > 0) {
    return user.roles.includes(role);  // Multi-Role-aware
  }
  return user.role === role;
}
```

`hasRole` ist multi-role-aware, wird aber nur teilweise genutzt.

## Design

### Aktive Rolle State

In `AuthContext`:
- `activeRole: string | null` — die vom User gewählte View
- Default: `null` (= primary role)
- Persistenz: `localStorage['wirtschaft-active-role']`
- Helper: `setActiveRole(role: string | null)`

### UI: RoleSwitcher im AppShell

- Dropdown in der Topbar, nur sichtbar wenn `user.roles.length > 1`
- Optionen: alle Rollen + Label (z.B. "Verbraucher", "Admin", "Kommune", "Erzeuger")
- Bei Wechsel: `setActiveRole(role)` + Page-Reload oder Re-Fetch aller Queries

### Routing-Logic

`RoleGuard` checkt: `user.roles.includes(required)` (statt `user.role === required`)
- Bereits `hasRole()` nutzen

`AppShell` zeigt je nach `activeRole` unterschiedliche Nav-Items:
- CONSUMER → "Entdecken", "Suche", "Bestellungen", "Favoriten"
- PRODUCER → + "Mein Betrieb", "Bestellungen-Kanban", "Produkte"
- ADMIN → + "User-Management", "Audit-Log", "Beta-Signups", etc.
- MUNICIPAL → + "Municipal-Dashboard", "Edge-Nodes", "Pilot-Regionen"

## Tasks

### Task 1: activeRole in AuthContext
**Files:** `apps/webapp/src/lib/auth-context.tsx`

- [ ] `activeRole: string | null` State
- [ ] Load aus localStorage on mount
- [ ] `setActiveRole(role)` mit Persistenz
- [ ] Bei Login: Reset activeRole = null
- [ ] Bei Logout: Clear localStorage

### Task 2: RoleSwitcher-Komponente
**Files:** `apps/webapp/src/components/layout/RoleSwitcher.tsx` (neu)

- [ ] Dropdown-UI mit Material Symbols "swap_horiz" Icon
- [ ] Role-Labels via i18n (de: Verbraucher/Erzeuger/Kommune/Admin)
- [ ] Click auf Rolle → `setActiveRole(role)`
- [ ] Sichtbar nur wenn `user.roles.length > 1`
- [ ] Tests mit verschiedenen User-State

### Task 3: AppShell zeigt RoleSwitcher
**Files:** `apps/webapp/src/components/layout/AppShell.tsx`

- [ ] RoleSwitcher in Topbar einbauen (rechts neben User-Name)
- [ ] Visual Indicator welche Rolle aktiv ist
- [ ] Mobile: kompakter (nur Icon + aktive Rolle)

### Task 4: RoleGuard nutzt activeRole
**Files:** `apps/webapp/src/lib/RoleGuard.tsx`

- [ ] Statt `user.role === required` → `user.roles.includes(required)` ODER check auf `activeRole`
- [ ] Tests für verschiedene Szenarien

### Task 5: Backend liefert `activeRole` Konzept
**Files:** `apps/server/src/lib/auth.ts` (JWT signing)

- Optional: JWT-Claim `activeRole` (oder Frontend-only, via localStorage)
- Trade-off: JWT-claim erlaubt Server-Side-Auth, aber Frontend-Only ist einfacher
- **Entscheidung:** Frontend-only, weil:
  - Alle Auth-Checks auf Backend nutzen `roles[]`, nicht primary
  - Active-Role ist View-Concern, nicht Auth-Concern
  - Refresh-Token rotiert alle 15min, kein State-Verlust

## Acceptance

- [ ] User mit `roles=[ADMIN, MUNICIPAL]` kann im UI zwischen "Admin" und "Kommune" wechseln
- [ ] Nav-Items ändern sich je nach aktiver Rolle
- [ ] Aktive Rolle überlebt Page-Reload (localStorage)
- [ ] Aktive Rolle wird bei Logout geclear
- [ ] Single-Role-User (z.B. CONSUMER) sieht kein Switcher
- [ ] RoleGuard akzeptiert User mit secondary-Role

## Out of Scope

- Server-Side active-role Check (Frontend-only, per Decision oben)
- Persistente Role-Indicators im DB (z.B. "last used role" für Auto-Select)
- Multi-Tab-Role-Sync via BroadcastChannel
