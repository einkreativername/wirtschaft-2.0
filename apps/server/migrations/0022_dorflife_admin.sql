-- 0022_dorflife_admin.sql
-- Digital Dorflife — User-Administration-Erweiterung (Welle 10)
--
-- Neue Tabellen für die Dorflife-User-Administration:
--   - audit_log       : Wer hat wann was geändert (Admin-Aktionen)
--   - pilot_regions   : Kommunen als Pilot-Region registriert
--   - edge_nodes      : Edge-Cloud-Registry (Leaf / Cluster / Municipal)
--   - user_status_history : Status-Übergänge pro User (PENDING → ACTIVE → …)
--
-- Idempotent: alle CREATE/ALTER nutzen IF (NOT) EXISTS.

SET search_path TO wirtschaft2, public;

-- ─── audit_log ────────────────────────────────────────────────────────
-- Immutable: kein UPDATE, kein DELETE-Endpoint. Append-only.

CREATE TABLE IF NOT EXISTS audit_log (
  id           BIGSERIAL PRIMARY KEY,
  actor_id     BIGINT REFERENCES users(id) ON DELETE SET NULL,
  actor_email  VARCHAR(255),          -- Snapshot, falls User später gelöscht
  action       VARCHAR(64) NOT NULL,  -- e.g. 'user.role_change', 'user.status_change', 'pilot.create'
  target_type  VARCHAR(64) NOT NULL,  -- e.g. 'user', 'pilot_region', 'edge_node'
  target_id    VARCHAR(64),           -- string (BIGINT als text) für Flexibilität
  metadata     JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address   VARCHAR(64),
  user_agent   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_actor      ON audit_log(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_action     ON audit_log(action);
CREATE INDEX IF NOT EXISTS idx_audit_target     ON audit_log(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_log(created_at DESC);

-- ─── pilot_regions ────────────────────────────────────────────────────
-- Eine Pilot-Region gehört genau einer Kommune (User mit role=MUNICIPAL).
-- Pilot-Status: PENDING (Antrag gestellt) → APPROVED → ACTIVE → ARCHIVED

CREATE TABLE IF NOT EXISTS pilot_regions (
  id                    BIGSERIAL PRIMARY KEY,
  municipal_user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                  VARCHAR(128) NOT NULL,           -- e.g. 'Konstanz'
  slug                  VARCHAR(64) NOT NULL UNIQUE,     -- e.g. 'konstanz'
  state                 VARCHAR(8) NOT NULL DEFAULT 'BW', -- Bundesland
  population            INTEGER,
  area_km2              REAL,
  status                VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  approved_at           TIMESTAMPTZ,
  approved_by           BIGINT REFERENCES users(id) ON DELETE SET NULL,
  go_live_at            TIMESTAMPTZ,                     -- Wann wurde Live geschaltet
  notes                 TEXT,
  -- Digital-Dorf-spezifische Konfiguration
  data_residency        BOOLEAN NOT NULL DEFAULT true,   -- Datenhoheit bleibt im Dorf
  offline_guarantee_hours INTEGER NOT NULL DEFAULT 48,
  -- Adresse (für Karte)
  latitude              DOUBLE PRECISION,
  longitude             DOUBLE PRECISION,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at            TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_pilot_muni_active
  ON pilot_regions(municipal_user_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_pilot_status ON pilot_regions(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_pilot_slug   ON pilot_regions(slug);

-- ─── edge_nodes ───────────────────────────────────────────────────────
-- Edge-Node = Edge-Cloud-Server im Dorf.
-- 3 Typen: LEAF (Straßenlaterne), CLUSTER_HEAD (Hofladen), MUNICIPAL (Rathaus)
-- Heartbeat-System: 48h Offline-Garantie.

CREATE TABLE IF NOT EXISTS edge_nodes (
  id                    BIGSERIAL PRIMARY KEY,
  pilot_region_id       BIGINT NOT NULL REFERENCES pilot_regions(id) ON DELETE CASCADE,
  name                  VARCHAR(128) NOT NULL,           -- e.g. 'Rathaus Konstanz'
  node_type             VARCHAR(32) NOT NULL,           -- LEAF | CLUSTER_HEAD | MUNICIPAL
  hardware_id           VARCHAR(128),                   -- MAC oder Serial
  ip_address            VARCHAR(64),
  mac_address           VARCHAR(32),
  -- Geo
  latitude              DOUBLE PRECISION,
  longitude             DOUBLE PRECISION,
  address               TEXT,
  -- Health / Heartbeat
  last_heartbeat_at     TIMESTAMPTZ,
  last_heartbeat_status VARCHAR(32) DEFAULT 'UNKNOWN',  -- OK | DEGRADED | OFFLINE
  firmware_version      VARCHAR(32),
  storage_gb            INTEGER,
  ram_mb                INTEGER,
  -- Status
  is_active             BOOLEAN NOT NULL DEFAULT true,
  commissioned_at       TIMESTAMPTZ,
  decommissioned_at     TIMESTAMPTZ,
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at            TIMESTAMPTZ,
  CONSTRAINT chk_node_type CHECK (node_type IN ('LEAF', 'CLUSTER_HEAD', 'MUNICIPAL'))
);

CREATE INDEX IF NOT EXISTS idx_edge_pilot     ON edge_nodes(pilot_region_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_edge_type      ON edge_nodes(node_type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_edge_heartbeat ON edge_nodes(last_heartbeat_at);
CREATE INDEX IF NOT EXISTS idx_edge_active    ON edge_nodes(is_active) WHERE deleted_at IS NULL;

-- ─── user_status_history ──────────────────────────────────────────────
-- Append-only: jede Status-Änderung wird hier festgehalten.

CREATE TABLE IF NOT EXISTS user_status_history (
  id           BIGSERIAL PRIMARY KEY,
  user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  from_status  VARCHAR(32),                       -- NULL = initial
  to_status    VARCHAR(32) NOT NULL,              -- 'ACTIVE' | 'SUSPENDED' | 'PENDING' | 'ARCHIVED'
  reason       TEXT,
  changed_by   BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ush_user     ON user_status_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ush_changed  ON user_status_history(changed_by);

-- ─── users erweitern: dorflife_spezifisch ─────────────────────────────
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS dorflife_employee_id VARCHAR(64),
  ADD COLUMN IF NOT EXISTS dorflife_aura_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS dorflife_aura_visibility VARCHAR(32) NOT NULL DEFAULT 'OPT_IN';

CREATE INDEX IF NOT EXISTS idx_users_dorflife_employee
  ON users(dorflife_employee_id) WHERE dorflife_employee_id IS NOT NULL;

-- ─── municipal_profiles erweitern: Pilot-Bezug ────────────────────────
ALTER TABLE municipal_profiles
  ADD COLUMN IF NOT EXISTS pilot_region_id BIGINT REFERENCES pilot_regions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS department VARCHAR(128),
  ADD COLUMN IF NOT EXISTS phone_office VARCHAR(32);

CREATE INDEX IF NOT EXISTS idx_muni_profile_pilot
  ON municipal_profiles(pilot_region_id) WHERE pilot_region_id IS NOT NULL;
