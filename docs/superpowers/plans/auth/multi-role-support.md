# Multi-Role Support für User (Admin soll alle Rollen haben)

## Goal

User können mehrere Rollen gleichzeitig haben (`roles: string[]` statt nur `role: string`). Admin-User (z.B. Sebi) bekommen `roles: ['ADMIN', 'CONSUMER', 'PRODUCER', 'MUNICIPAL']` und sind damit autorisiert für alle rollenbasierten Routen.

- **DB:** Neue `roles text[]` Spalte auf `users` (default `['CONSUMER']`), `role` bleibt als "primary role" für Anzeige
- **JWT:** Neuer `roles` Claim, `role` bleibt für Backward-Compat
- **Middleware:** `requireRole()` akzeptiert wenn der User mindestens eine der erlaubten Rollen hat
- **Auth-Context:** Frontend bekommt `user.roles` und kann Role-Switcher anbieten
- **Migration 0027:** `roles` Spalte hinzufügen, alle existierenden User backfillen, Sebi explizit auf alle 4 Rollen setzen

## Bestehend

- `users.role` ist `varchar(32)` mit Check-Constraint `'CONSUMER' | 'PRODUCER' | 'MUNICIPAL' | 'ADMIN'`
- JWT-Payload: `{ sub, role, email, iat, exp }` — eine `role` als String
- `requireRole(role | role[])` Middleware: `if (!allowedRoles.includes(user.role))`
- Auth-Context: `user.role: string` (single)
- AppShell: rendert Nav-Items basierend auf `user.role === 'ADMIN'` etc. (single check)
- Routes (z.B. `/admin`, `/municipal`) prüfen via `requireRole` — single role

## Was fehlt

1. **Migration 0027:** `roles text[]` Spalte + Backfill
2. **Schema-Type:** User interface bekommt `roles: string[]`
3. **Auth-Lib (server):** JWT sign/verify payload inkl. `roles: string[]`
4. **Middleware:** `requireRole` checkt `user.roles.some(r => allowedRoles.includes(r))`
5. **Auth-Context (webapp):** `user.roles: string[]` exposed
6. **Role-Switcher:** Optional — Dropdown in AppShell zum Wechseln der aktiven "View" (per localStorage)
7. **Sebi-Update:** Setze `roles = ['ADMIN', 'CONSUMER', 'PRODUCER', 'MUNICIPAL']`
8. **Tests:** Update für Auth-Lib, Middleware, Auth-Context
9. **Doku:** AGENTS.md-Notiz zum Multi-Role-Pattern

## Implementation

### 1. Migration `0027_user_roles_array.sql`

```sql
-- Add roles array column (default to current role for backward compat)
ALTER TABLE wirtschaft2.users
  ADD COLUMN roles VARCHAR(32)[] NOT NULL DEFAULT ARRAY['CONSUMER']::VARCHAR(32][];

-- Backfill: copy single role → array
UPDATE wirtschaft2.users SET roles = ARRAY[role];

-- Promote Sebi to multi-role (admin + all 3 customer-facing roles)
UPDATE wirtschaft2.users
SET roles = ARRAY['ADMIN', 'CONSUMER', 'PRODUCER', 'MUNICIPAL']::VARCHAR(32)[]
WHERE email = 's.knau@icloud.com';

-- Add check constraint: at least one role, all from valid set
ALTER TABLE wirtschaft2.users
  ADD CONSTRAINT users_roles_valid CHECK (
    array_length(roles, 1) >= 1
    AND roles <@ ARRAY['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN']::VARCHAR(32)[]
  );

-- Index for fast "all users with role X" queries
CREATE INDEX idx_users_roles ON wirtschaft2.users USING GIN (roles);
```

### 2. Drizzle schema (`apps/server/src/db/schema.ts`)

```ts
export const USER_ROLES = ['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// users table:
roles: varchar('roles', { length: 32, enum: USER_ROLES })
  .array()
  .notNull()
  .default(sql`ARRAY['CONSUMER']::varchar[]`),
```

Type-erweiterung:
```ts
export type User = typeof users.$inferSelect;
// New: roles array, primary role = roles[0]
export type UserWithRoles = User & { roles: UserRole[]; role: UserRole };
```

### 3. Auth-Lib (`apps/server/src/lib/auth.ts`)

```ts
export interface JWTPayload {
  sub: string;
  role: UserRole;       // primary role, für Backward-Compat
  roles: UserRole[];    // alle Rollen
  email: string;
  iat?: number;
  exp?: number;
}

export function signAccessToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, getSecret(), { algorithm: 'HS256', expiresIn: ACCESS_TOKEN_TTL });
}

export function verifyAccessToken(token: string): JWTPayload {
  const decoded = jwt.verify(token, getSecret(), { algorithms: ['HS256'] }) as JWTPayload;
  if (!decoded.sub) throw new Error('Token missing subject (sub)');
  // Backward-Compat: alte Tokens haben nur `role`, kein `roles`
  if (!decoded.roles && decoded.role) {
    decoded.roles = [decoded.role];
  }
  return decoded;
}
```

### 4. Middleware (`apps/server/src/middleware/auth.ts`)

```ts
export function requireRole(role: UserRole | UserRole[]): RequestHandler {
  const allowedRoles = Array.isArray(role) ? role : [role];
  return (req, res, next) => {
    const user = (req as AuthenticatedRequest).user;
    if (!user) {
      sendError(res, 401, 'Unauthenticated', 'UNAUTHORIZED');
      return;
    }
    // Multi-Role: user darf wenn er mindestens eine der erlaubten Rollen hat
    const userRoles = user.roles ?? [user.role];
    if (!userRoles.some((r) => allowedRoles.includes(r))) {
      sendError(res, 403, `Requires role: ${allowedRoles.join(' or ')}`, 'FORBIDDEN');
      return;
    }
    next();
  };
}
```

### 5. Auth-Context (`apps/webapp/src/lib/auth-context.tsx`)

```ts
export interface User {
  // ...existing fields
  role: string;       // primary role
  roles: string[];    // alle Rollen
}

// Helper: prüfe ob user eine bestimmte Rolle hat
export function hasRole(user: User | null, role: string): boolean {
  if (!user) return false;
  return user.roles?.includes(role) ?? user.role === role;
}
```

### 6. Role-Switcher in AppShell (optional, nice-to-have)

Lokaler Switch (localStorage), welche "View" gerade aktiv ist:
- Default: erste Rolle aus `roles` (oder `role`)
- Klick auf "View als Consumer" → speichert `currentRole: 'CONSUMER'`, Nav-Items werden entsprechend gefiltert
- Backend-Calls nutzen weiterhin alle Rollen (Middleware akzeptiert alles)

Wenn nicht gewünscht, kann das Frontend einfach alle relevanten Sektionen gleichzeitig zeigen (Admin sieht Admin-Nav + Consumer-Buttons + Producer-Buttons etc.).

### 7. Sebi-Update direkt im SQL

```sql
UPDATE wirtschaft2.users
SET roles = ARRAY['ADMIN', 'CONSUMER', 'PRODUCER', 'MUNICIPAL']
WHERE email = 's.knau@icloud.com';
```

### 8. Tests

Update für:
- `apps/server/src/lib/__tests__/auth.test.ts` — sign/verify mit roles array
- `apps/server/src/__tests__/middleware/auth.test.ts` — requireRole mit multi-role
- `apps/webapp/src/lib/__tests__/auth-context.test.ts` — falls existent, hasRole helper

### 9. Doku

`AGENTS.md` Abschnitt "Code style" erweitern:
```md
- **Multi-Role (2026-08-07):** `users.roles` ist ein Array. JWT trägt `role` (primary) + `roles` (alle).
  `requireRole` akzeptiert wenn der User mindestens eine der erlaubten Rollen hat. Primary role = `roles[0]`.
  Admin-User bekommen oft `['ADMIN', 'CONSUMER', 'PRODUCER', 'MUNICIPAL']` für vollen Zugriff.
```

## Acceptance

- [ ] Migration 0027 angewendet (Roles-Array + Sebi-Update)
- [ ] `requireRole('ADMIN')` akzeptiert User mit `roles: ['ADMIN', 'CONSUMER']` (true)
- [ ] `requireRole(['MUNICIPAL', 'ADMIN'])` akzeptiert User mit `roles: ['PRODUCER', 'MUNICIPAL']` (true)
- [ ] Sebi-Login → JWT hat `roles: ['ADMIN', 'CONSUMER', 'PRODUCER', 'MUNICIPAL']`
- [ ] `user.roles` exposed in auth-context
- [ ] AppShell rendert alle relevanten Nav-Items (Admin-Nav + Consumer-Links + Producer-Links)
- [ ] Bestehende User ohne Multi-Role (default `['CONSUMER']`) verhalten sich wie vorher
- [ ] Tests grün: `pnpm lint` 0/0/0, `pnpm typecheck` grün
- [ ] `pnpm test` server + webapp grün (mit den 5 pre-existing failures)

## Out-of-Scope

- Role-Switcher-Dropdown im UI (optional, nice-to-have, kann folgen)
- Per-Group-Rollen (`role_in_group`: OWNER/STAFF/MEMBER/VIEWER) — bleibt unverändert
- Fine-Grained-Permissions (z.B. "kann Reviews löschen" separat von "ist ADMIN")
- Migrations-Tool zum bequemen Hinzufügen/Entfernen von Rollen pro User
