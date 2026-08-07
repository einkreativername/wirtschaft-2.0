-- Migration 0027: Multi-Role Support für User
--
-- Hintergrund: Bisher hatte jeder User genau eine Rolle (users.role). Für Admin-
-- User, die gleichzeitig auch Consumer/Producer/Municipal-Funktionen brauchen
-- (z.B. Sebi als Super-Admin), ist eine Multi-Role-Unterstützung nötig.
--
-- Diese Migration:
-- 1. Fügt eine roles text[] Spalte hinzu
-- 2. Backfillt: roles = ARRAY[role] für alle existierenden User
-- 3. Promoviert Sebi zu ['ADMIN', 'CONSUMER', 'PRODUCER', 'MUNICIPAL']
-- 4. Fügt Check-Constraint für valide Rollen hinzu
-- 5. Erstellt GIN-Index für schnelle "all users with role X"-Queries

ALTER TABLE wirtschaft2.users
  ADD COLUMN roles VARCHAR(32)[] NOT NULL DEFAULT ARRAY['CONSUMER']::VARCHAR(32)[];

-- Backfill: single role → array
UPDATE wirtschaft2.users SET roles = ARRAY[role];

-- Sebi zu Multi-Role-Admin promovieren
UPDATE wirtschaft2.users
SET roles = ARRAY['ADMIN', 'CONSUMER', 'PRODUCER', 'MUNICIPAL']::VARCHAR(32)[]
WHERE email = 's.knau@icloud.com';

-- Check-Constraint: mindestens 1 Rolle, alle aus valid set
ALTER TABLE wirtschaft2.users
  ADD CONSTRAINT users_roles_valid CHECK (
    array_length(roles, 1) >= 1
    AND roles <@ ARRAY['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN']::VARCHAR(32)[]
  );

-- GIN-Index für "find all users with role X" Queries
CREATE INDEX idx_users_roles ON wirtschaft2.users USING GIN (roles);
