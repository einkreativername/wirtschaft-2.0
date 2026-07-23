# ADR-0007: Domain-Strategy (User-Groups + Permissions)

- **Status:** Accepted (Rev1: 2026-07-23 — Group-basierte User-Architektur)
- **Datum Original:** 2026-07-23
- **Datum Rev1:** 2026-07-23 (gleicher Tag, nach User-Feedback zu Generalisierung)
- **Kontext:** WIRtschaft 2.0 hat verschiedene Zielgruppen: Consumer, Municipal, Producer. Mit wachsendem Scope werden weitere "Anbieter"-Typen relevant (Handwerker, Hausverwaltungen, etc.).

## Context

Drei vordefinierte Rollen (CONSUMER, PRODUCER, MUNICIPAL) sind zu eng für die langfristige Vision. Sebi möchte:
- "Producer" verallgemeinern zu "Business" (jede Art von Anbieter, nicht nur Landwirtschaft)
- Tischler, Hausverwaltungen, Handwerker als Business-Typen ermöglichen
- Multi-Rolle: ein User kann gleichzeitig Consumer und Business sein
- Subcategories für Business-Typ (LANDWIRTSCHAFT, HANDWERK, HAUSVERWALTUNG, etc.)

## Decision (Rev1)

**Group-basierte Architektur** mit 4 Kern-Tabellen:

```
users (Auth-Data, Identity)
  ↓ many-to-many via
user_groups (Memberships)
  ↓ belongs-to
groups (Profile-Daten, type, subcategory, address, geo, verified, ...)
```

### Group-Typ-Enum

```typescript
type GroupType = 'CONSUMER' | 'MUNICIPAL' | 'BUSINESS';
```

### Business-Subcategory-Enum (optional, nur für BUSINESS)

```typescript
type BusinessSubcategory =
  | 'LANDWIRTSCHAFT'      // Gemüse, Obst, Eier, Milch
  | 'HANDWERK'           // Tischler, Schreiner, Elektriker
  | 'HAUSVERWALTUNG'     // Property-Management
  | 'DIENSTLEISTUNG'     // Catering, Liefer-Service
  | 'GASTRO'             // Restaurants, Cafés, Imbiss
  | 'GESUNDHEIT'         // Apotheken, Sanitätshäuser
  | 'BILDUNG'            // Schulen, Kurse
  | 'SONSTIGE';          // Catch-all
```

### Role-in-Group-Enum (Team-Management)

```typescript
type RoleInGroup = 'OWNER' | 'STAFF' | 'MEMBER' | 'VIEWER';
```

- OWNER: kann Group löschen, Mitglieder verwalten, Verification beantragen
- STAFF: kann Produkte/Offers anlegen, Bestellungen bearbeiten
- MEMBER: kann lesen, schreiben (z.B. Reviews)
- VIEWER: nur lesen (z.B. Investor, Auditor)

### Permissions-Modell

Eine User-Action erfordert:
1. Authentication (gültiges JWT)
2. Group-Membership: User muss Mitglied der Group sein, für die die Action ausgeführt wird
3. Role-in-Group: User muss die richtige Role haben (z.B. STAFF für Produkt-Edit)
4. Optional: Verification (z.B. `groups.is_verified=true` für "Verified Business"-Badge)

Beispiel: Producer erstellt ein Produkt
- User X ist authenticated
- User X ist STAFF in Group G (type=BUSINESS, subcategory=LANDWIRTSCHAFT)
- Group G muss `is_verified=true` sein (oder User hat noch Grace-Period)

### Token-Context

JWT enthält weiterhin:
- `sub`: User-ID
- `role`: User-Level-Role (CONSUMER | STAFF | ADMIN | MUNICIPAL) — grobe Permission-Stufe
- `email`: User-Email

Zusätzlich (in Welle 4+): `currentGroupId` (aktive Group im UI-Kontext, kann gewechselt werden)

### Multi-Rolle-Beispiele

**Beispiel 1: Bauer der auch einkauft**
- User 1: ist Consumer (einkauft) + Business-Landwirt (verkauft)
- `user_groups`: 2 Einträge
  - (User 1, Group A [type=CONSUMER], role=MEMBER, is_primary=true)
  - (User 1, Group B [type=BUSINESS, subcategory=LANDWIRTSCHAFT], role=OWNER, is_primary=false)

**Beispiel 2: Tischler + Hausverwaltung als Duo**
- User 2: ist Business-Handwerker (verkauft Möbel)
- User 3: ist Business-Hausverwaltung (kauft für Kunden ein)
- Kein User-Membership, aber Group-Membership: User 3 ist STAFF in Group C (Hausverwaltung-Firma)

**Beispiel 3: Gemeinde-Pilot**
- User 4: ist MUNICIPAL (Verwaltungsmitarbeiter)
- `user_groups`: (User 4, Group D [type=MUNICIPAL, municipality="Löcknitz"], role=STAFF, is_primary=true)

## Backwards-Compatibility (Migrations-Strategie)

### Aktueller Stand (vor Rev1)

- `users.role` (varchar) — grobe Permission-Stufe
- `producer_profiles`, `consumer_profiles`, `municipal_profiles` — 1:1-Profile

### Migrations-Plan

| Welle | Aktion |
|-------|--------|
| **Welle 2 (jetzt)** | Neue Tabellen: `groups`, `user_groups`. Alte Profile-Tabellen bleiben (deprecated). |
| **Welle 2 (jetzt)** | `userService` hat neue Methoden: `getUserGroups`, `addUserToGroup`, `removeUserFromGroup`. Alte Methoden (`getProducerProfile`, etc.) als deprecated markiert. |
| **Welle 2 (jetzt)** | Register-Endpoint: User wird automatisch zu 1 Group zugeordnet (default: CONSUMER). Optional kann bei Register eine BUSINESS-Group mit-erstellt werden. |
| **Welle 5+** | Alte Routes (`/users/:id/producer`, etc.) durch `/groups/:id` ersetzen. UI migrieren. |
| **Welle 7 (Daten-Migration)** | 1.0-Daten in neue Struktur: `producer_profiles`-Einträge werden zu `groups(type=BUSINESS, subcategory=LANDWIRTSCHAFT)` + `user_groups`-Einträgen. |

### Alte Tabellen: Deprecated, nicht gelöscht

Reasoning:
- 1.0-Daten-Migration in Welle 7 braucht die Tabellen
- Breaking-Changes an API-Routes erst in Welle 5 (mit Deprecation-Warning)
- Schrittweise Migration verhindert Big-Bang-Refactor

## Consequences

### Positiv
- **Offenes Konzept:** Beliebige Anbieter-Typen ohne Schema-Migration (nur neue Subcategory)
- **Multi-Rolle:** User können mehrere Rollen haben
- **Team-Management:** Staff-Members für Businesses ohne separaten User-Account
- **Skalierbar:** Municipal- und Business-Groups können wachsen (mehr Members)
- **Verifikations-Workflow:** Zentrale `is_verified`-Logik für alle Group-Typen

### Negativ
- **Komplexere Queries:** Statt "user hat role=PRODUCER" muss "user ist Member einer Group mit type=BUSINESS" abgefragt werden
- **Migration-Aufwand:** Welle 7 muss 1.0-Daten konvertieren
- **Token-Context-Komplexität:** Frontend muss wissen, in welcher Group-Context der User gerade agiert

### Mitigations
- **Helper-Funktionen:** `userService.getUserGroupIds(userId)` cached
- **JWT-Group-Context:** Welle 4 fügt `currentGroupId` ins Token ein
- **Frontend-Layer:** Group-Switcher im Header (Welle 4+)

## Alternatives Considered (bleibt)

### Status Quo (nur CONSUMER/PRODUCER/MUNICIPAL)
- ❌ Blockiert Handwerker, Hausverwaltungen, etc.
- ❌ Erfordert Schema-Migration für jeden neuen Anbieter-Typ

### PostgreSQL-Rollen-System (RBAC)
- ❌ Zu generisch, schwer typsicher zu machen
- ❌ Permission-Checks verstreut über Code

### Separate Services pro Anbieter-Typ
- ❌ Code-Duplikation
- ❌ Multi-Rolle schwer abzubilden

## Notes

- Lexiclaw hat ein ähnliches Pattern (User-Profile mit role-Array, aber nicht so generalisiert)
- DigitalDorf: 1 User × 1 Role (kein Multi-Rolle)
- WIRtschaft 2.0: erstes System mit echter Many-to-Many User×Group

## Status Updates

- **2026-07-23 (Original):** Accepted (3 Rollen, 1:1 Profile)
- **2026-07-23 (Rev1, gleicher Tag):** Accepted (Group-basiert, many-to-many, Multi-Rolle)
