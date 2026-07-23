import { pgTable, bigserial, varchar, text, boolean, timestamp, bigint, index, uniqueIndex, integer, real, doublePrecision, jsonb } from 'drizzle-orm/pg-core';

/**
 * WIRtschaft 2.0 — User-Schema (Welle 1)
 *
 * In Welle 1: nur users + refresh_tokens
 * In Welle 2: + producer_profiles, consumer_profiles, municipal_profiles
 */
export const users = pgTable('users', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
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
  language: varchar('language', { length: 8 }).notNull().default('de'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  emailIdx: uniqueIndex('idx_users_email').on(t.email),
  roleIdx: index('idx_users_role').on(t.role),
  deletedAtIdx: index('idx_users_deleted_at').on(t.deletedAt),
}));

/**
 * Refresh-Tokens für JWT-Auth
 */
export const refreshTokens = pgTable('refresh_tokens', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  familyId: varchar('family_id', { length: 64 }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  userAgent: text('user_agent'),
  ipAddress: varchar('ip_address', { length: 64 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  tokenHashIdx: uniqueIndex('idx_refresh_tokens_token_hash').on(t.tokenHash),
  userIdIdx: index('idx_refresh_tokens_user_id').on(t.userId),
  familyIdIdx: index('idx_refresh_tokens_family_id').on(t.familyId),
  expiresAtIdx: index('idx_refresh_tokens_expires_at').on(t.expiresAt),
}));

// ─── Profile-Tabellen (Welle 2) ─────────────────────────────────────

/**
 * Producer-Profile (1:1 zu users)
 */
export const producerProfiles = pgTable('producer_profiles', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  businessName: varchar('business_name', { length: 255 }).notNull(),
  description: text('description'),
  address: text('address'),
  city: varchar('city', { length: 128 }),
  postalCode: varchar('postal_code', { length: 16 }),
  country: varchar('country', { length: 2 }).notNull().default('DE'),
  phone: varchar('phone', { length: 32 }),
  website: text('website'),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  isVerified: boolean('is_verified').notNull().default(false),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  coverImage: text('cover_image'),
  profileImage: text('profile_image'),
  taxId: varchar('tax_id', { length: 32 }),
  productCount: integer('product_count').notNull().default(0),
  totalSalesCents: bigint('total_sales_cents', { mode: 'number' }).notNull().default(0),
  ratingAvg: real('rating_avg'),
  ratingCount: integer('rating_count').notNull().default(0),
  metadata: jsonb('metadata').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  userIdIdx: uniqueIndex('idx_producer_profiles_user_id').on(t.userId),
  isVerifiedIdx: index('idx_producer_profiles_is_verified').on(t.isVerified),
  cityIdx: index('idx_producer_profiles_city').on(t.city),
}));

/**
 * Consumer-Profile (1:1 zu users)
 */
export const consumerProfiles = pgTable('consumer_profiles', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  displayName: varchar('display_name', { length: 64 }),
  defaultLatitude: doublePrecision('default_latitude'),
  defaultLongitude: doublePrecision('default_longitude'),
  defaultRadiusKm: integer('default_radius_km').notNull().default(50),
  defaultCity: varchar('default_city', { length: 128 }),
  notifyOrders: boolean('notify_orders').notNull().default(true),
  notifyPickupReminders: boolean('notify_pickup_reminders').notNull().default(true),
  notifyProducerMessages: boolean('notify_producer_messages').notNull().default(true),
  notifyMarketing: boolean('notify_marketing').notNull().default(false),
  notifyViaPush: boolean('notify_via_push').notNull().default(true),
  notifyViaEmail: boolean('notify_via_email').notNull().default(true),
  profilePublic: boolean('profile_public').notNull().default(true),
  showOrderHistory: boolean('show_order_history').notNull().default(true),
  totalOrders: integer('total_orders').notNull().default(0),
  totalSpentCents: bigint('total_spent_cents', { mode: 'number' }).notNull().default(0),
  metadata: jsonb('metadata').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  userIdIdx: uniqueIndex('idx_consumer_profiles_user_id').on(t.userId),
}));

/**
 * Municipal-Profile (1:1 zu users, B2G)
 */
export const municipalProfiles = pgTable('municipal_profiles', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  municipality: varchar('municipality', { length: 128 }).notNull(),
  municipalityCode: varchar('municipality_code', { length: 16 }),
  district: varchar('district', { length: 128 }),
  state: varchar('state', { length: 64 }),
  country: varchar('country', { length: 2 }).notNull().default('DE'),
  contactPerson: varchar('contact_person', { length: 128 }),
  contactEmail: varchar('contact_email', { length: 255 }),
  contactPhone: varchar('contact_phone', { length: 32 }),
  isVerified: boolean('is_verified').notNull().default(false),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  serviceZipCodes: text('service_zip_codes').array(),
  serviceAreaGeo: jsonb('service_area_geo'),
  registeredProducers: integer('registered_producers').notNull().default(0),
  registeredConsumers: integer('registered_consumers').notNull().default(0),
  monthlyOrders: integer('monthly_orders').notNull().default(0),
  co2SavedKg: real('co2_saved_kg').notNull().default(0),
  metadata: jsonb('metadata').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  userIdIdx: uniqueIndex('idx_municipal_profiles_user_id').on(t.userId),
  municipalityIdx: index('idx_municipal_profiles_municipality').on(t.municipality),
  isVerifiedIdx: index('idx_municipal_profiles_is_verified').on(t.isVerified),
}));

// Type-Exports
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type RefreshToken = typeof refreshTokens.$inferSelect;
export type NewRefreshToken = typeof refreshTokens.$inferInsert;
export type ProducerProfile = typeof producerProfiles.$inferSelect;
export type NewProducerProfile = typeof producerProfiles.$inferInsert;
export type ConsumerProfile = typeof consumerProfiles.$inferSelect;
export type NewConsumerProfile = typeof consumerProfiles.$inferInsert;
export type MunicipalProfile = typeof municipalProfiles.$inferSelect;
export type NewMunicipalProfile = typeof municipalProfiles.$inferInsert;
