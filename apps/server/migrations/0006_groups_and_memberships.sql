-- 0006_groups_and_memberships.sql
-- WIRtschaft 2.0 — Group-basierte User-Architektur (ADR-0007 Rev1)
--
-- Konzept: User × Group = many-to-many
-- Groups haben einen type (CONSUMER | MUNICIPAL | BUSINESS)
-- BUSINESS-Groups haben optional subcategory
-- user_groups definiert Membership + Role-in-Group

SET search_path TO wirtschaft2, public;

-- ─── Groups (Profile-Daten) ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS groups (
  id BIGSERIAL PRIMARY KEY,
  type VARCHAR(16) NOT NULL CHECK (type IN ('CONSUMER', 'MUNICIPAL', 'BUSINESS')),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE,
  description TEXT,
  -- Address
  address TEXT,
  city VARCHAR(128),
  postal_code VARCHAR(16),
  country VARCHAR(2) NOT NULL DEFAULT 'DE',
  -- Geo (für Map)
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  -- Business-spezifisch (optional, nur für type=BUSINESS)
  subcategory VARCHAR(32) CHECK (
    subcategory IS NULL OR subcategory IN (
      'LANDWIRTSCHAFT', 'HANDWERK', 'HAUSVERWALTUNG', 'DIENSTLEISTUNG',
      'GASTRO', 'GESUNDHEIT', 'BILDUNG', 'SONSTIGE'
    )
  ),
  tax_id VARCHAR(32),
  business_registration VARCHAR(64),
  -- Verification (Admin-Workflow)
  is_verified BOOLEAN NOT NULL DEFAULT false,
  verified_at TIMESTAMPTZ,
  verified_by BIGINT REFERENCES users(id),
  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_public BOOLEAN NOT NULL DEFAULT true,
  -- Media
  cover_image TEXT,
  profile_image TEXT,
  -- Stats (denormalized für Performance)
  member_count INTEGER NOT NULL DEFAULT 0,
  product_count INTEGER NOT NULL DEFAULT 0,
  total_sales_cents BIGINT NOT NULL DEFAULT 0,
  rating_avg REAL,
  rating_count INTEGER NOT NULL DEFAULT 0,
  -- Flexible Metadata (z.B. opening_hours, specialities, etc.)
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Audit
  created_by BIGINT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_groups_type ON groups(type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_groups_subcategory ON groups(subcategory) WHERE deleted_at IS NULL AND subcategory IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_groups_geo ON groups(latitude, longitude) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_groups_city ON groups(city) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_groups_is_verified ON groups(is_verified) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_groups_is_public ON groups(is_public) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_groups_name_trgm ON groups USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_groups_deleted_at ON groups(deleted_at);

-- ─── User-Groups (Many-to-Many) ──────────────────────────────────

CREATE TABLE IF NOT EXISTS user_groups (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id BIGINT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  -- Role innerhalb der Group
  role_in_group VARCHAR(16) NOT NULL DEFAULT 'MEMBER' CHECK (
    role_in_group IN ('OWNER', 'STAFF', 'MEMBER', 'VIEWER')
  ),
  -- Primary-Group (User hat genau 1 primary group)
  is_primary BOOLEAN NOT NULL DEFAULT false,
  -- Audit
  invited_by BIGINT REFERENCES users(id),
  invitation_accepted_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  -- Unique: ein User kann nur 1x pro Group sein
  UNIQUE(user_id, group_id)
);

-- Constraint: Max 1 primary group per user (DB-level, via partial index)
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_groups_one_primary
  ON user_groups(user_id)
  WHERE is_primary = true AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_user_groups_user_id ON user_groups(user_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_user_groups_group_id ON user_groups(group_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_user_groups_role ON user_groups(role_in_group) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_user_groups_deleted_at ON user_groups(deleted_at);

-- ─── Group-Invitations (Team-Recruiting) ─────────────────────────

CREATE TABLE IF NOT EXISTS group_invitations (
  id BIGSERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  role_in_group VARCHAR(16) NOT NULL DEFAULT 'MEMBER' CHECK (
    role_in_group IN ('OWNER', 'STAFF', 'MEMBER', 'VIEWER')
  ),
  token VARCHAR(128) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  invited_by BIGINT NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_group_invitations_token ON group_invitations(token);
CREATE INDEX IF NOT EXISTS idx_group_invitations_email ON group_invitations(email);
CREATE INDEX IF NOT EXISTS idx_group_invitations_group_id ON group_invitations(group_id);

-- ─── Helper: triggert für member_count auf groups ────────────────

CREATE OR REPLACE FUNCTION update_group_member_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.deleted_at IS NULL THEN
    UPDATE groups SET member_count = member_count + 1 WHERE id = NEW.group_id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
      UPDATE groups SET member_count = member_count - 1 WHERE id = NEW.group_id;
    ELSIF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
      UPDATE groups SET member_count = member_count + 1 WHERE id = NEW.group_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_group_member_count ON user_groups;
CREATE TRIGGER trg_update_group_member_count
  AFTER INSERT OR UPDATE ON user_groups
  FOR EACH ROW
  EXECUTE FUNCTION update_group_member_count();

-- ─── Note: pg_trgm extension needed (siehe init-db.sql) ──────────
-- Ist bereits in init-db.sql installiert
