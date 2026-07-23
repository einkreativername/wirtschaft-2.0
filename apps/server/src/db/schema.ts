import { pgTable, bigserial, varchar, text, boolean, timestamp, bigint, index, uniqueIndex } from 'drizzle-orm/pg-core';

/**
 * WIRtschaft 2.0 — User-Schema (Welle 1)
 *
 * In Welle 1: nur users + refresh_tokens
 * In Welle 2: producer_profiles, consumer_profiles
 * In Welle 7: ai_optin (kommt via Migration)
 */
export const users = pgTable('users', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  // Nullable für OAuth-only-User (Welle 2: Google, Apple, etc.)
  passwordHash: text('password_hash'),
  firstName: varchar('first_name', { length: 64 }),
  lastName: varchar('last_name', { length: 64 }),
  role: varchar('role', { length: 32 }).notNull().default('CONSUMER'),
  emailVerified: boolean('email_verified').notNull().default(false),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  image: text('image'),
  isActive: boolean('is_active').notNull().default(true),
  onboarded: boolean('onboarded').notNull().default(false),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  // ADR-0005: KI-Assistant-Features (Service kommt nicht, Schema behalten)
  wantsAIFeatures: boolean('wants_ai_features').notNull().default(false),
  aiChannel: varchar('ai_channel', { length: 16 }),
  // i18n-Sprache
  language: varchar('language', { length: 8 }).notNull().default('de'),
  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  // Soft-Delete (siehe softDelete.ts)
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  emailIdx: uniqueIndex('idx_users_email').on(t.email),
  roleIdx: index('idx_users_role').on(t.role),
  deletedAtIdx: index('idx_users_deleted_at').on(t.deletedAt),
}));

/**
 * Refresh-Tokens für JWT-Auth (Welle 1 Plan 03: Auth)
 *
 * Token selbst nur Client-side. Wir speichern nur den SHA-256-Hash.
 * Family-ID für Reuse-Detection (siehe Lexiclaw Bucket 01).
 */
export const refreshTokens = pgTable('refresh_tokens', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  // SHA-256-Hash des Tokens
  tokenHash: text('token_hash').notNull().unique(),
  // Family-ID für Reuse-Detection
  familyId: varchar('family_id', { length: 64 }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  // Audit
  userAgent: text('user_agent'),
  ipAddress: varchar('ip_address', { length: 64 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  tokenHashIdx: uniqueIndex('idx_refresh_tokens_token_hash').on(t.tokenHash),
  userIdIdx: index('idx_refresh_tokens_user_id').on(t.userId),
  familyIdIdx: index('idx_refresh_tokens_family_id').on(t.familyId),
  expiresAtIdx: index('idx_refresh_tokens_expires_at').on(t.expiresAt),
}));

// Type-Exports für TypeScript-User-Code
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type RefreshToken = typeof refreshTokens.$inferSelect;
export type NewRefreshToken = typeof refreshTokens.$inferInsert;
