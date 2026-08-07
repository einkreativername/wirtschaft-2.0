import { pgTable, bigserial, varchar, text, boolean, timestamp, bigint, index, uniqueIndex, integer, real, doublePrecision, jsonb, smallint } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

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
  // Welle Branding + Multi-Role: Alle Rollen, die der User innehat.
  // Primary role = roles[0] (für Backward-Compat und Anzeige).
  // JWT trägt beide — role (primary) und roles (alle).
  // Siehe docs/superpowers/plans/auth/multi-role-support.md
  roles: varchar('roles', { length: 32 })
    .array()
    .notNull()
    .default(sql`ARRAY['CONSUMER']::varchar[]`),
  emailVerified: boolean('email_verified').notNull().default(false),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  image: text('image'),
  bio: text('bio'),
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
  // Welle 8-03: Referral-Programme
  referralCode: varchar('referral_code', { length: 16 }),
  referredBy: bigint('referred_by', { mode: 'number' }),
  inviteCreditsCents: integer('invite_credits_cents').notNull().default(0),
  // Welle 10: Digital-Dorf-spezifische Felder
  dorflifeEmployeeId: varchar('dorflife_employee_id', { length: 64 }),
  dorflifeAuraEnabled: boolean('dorflife_aura_enabled').notNull().default(true),
  dorflifeAuraVisibility: varchar('dorflife_aura_visibility', { length: 32 }).notNull().default('OPT_IN'),
  // Welle 11 #11-7: Favorites-Notifications User-Setting
  notifyOnFavoriteGroupNewProduct: boolean('notify_on_favorite_group_new_product')
    .notNull()
    .default(true),
}, (t) => ({
  emailIdx: uniqueIndex('idx_users_email').on(t.email),
  referralCodeIdx: uniqueIndex('uq_users_referral_code').on(t.referralCode),
  roleIdx: index('idx_users_role').on(t.role),
  deletedAtIdx: index('idx_users_deleted_at').on(t.deletedAt),
  dorflifeEmployeeIdx: index('idx_users_dorflife_employee').on(t.dorflifeEmployeeId).where(sql`${t.dorflifeEmployeeId} IS NOT NULL`),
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
  // Welle 10: Digital-Dorf-spezifisch
  pilotRegionId: bigint('pilot_region_id', { mode: 'number' }).references(() => pilotRegions.id, { onDelete: 'set null' }),
  department: varchar('department', { length: 128 }),
  phoneOffice: varchar('phone_office', { length: 32 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  userIdIdx: uniqueIndex('idx_municipal_profiles_user_id').on(t.userId),
  municipalityIdx: index('idx_municipal_profiles_municipality').on(t.municipality),
  isVerifiedIdx: index('idx_municipal_profiles_is_verified').on(t.isVerified),
  pilotIdx: index('idx_muni_profile_pilot').on(t.pilotRegionId).where(sql`${t.pilotRegionId} IS NOT NULL`),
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

// ─── Group-Architektur (Welle 2 Rev2, ADR-0007-Rev1) ─────────────

/**
 * Group-Typ-Enum: CONSUMER | MUNICIPAL | BUSINESS
 */
export const GROUP_TYPES = ['CONSUMER', 'MUNICIPAL', 'BUSINESS'] as const;
export type GroupType = (typeof GROUP_TYPES)[number];

/**
 * Business-Subcategory-Enum (nur für type=BUSINESS)
 */
export const BUSINESS_SUBCATEGORIES = [
  'LANDWIRTSCHAFT',
  'HANDWERK',
  'HAUSVERWALTUNG',
  'DIENSTLEISTUNG',
  'GASTRO',
  'GESUNDHEIT',
  'BILDUNG',
  'SONSTIGE',
] as const;
export type BusinessSubcategory = (typeof BUSINESS_SUBCATEGORIES)[number];

/**
 * Role-in-Group-Enum
 */
export const ROLES_IN_GROUP = ['OWNER', 'STAFF', 'MEMBER', 'VIEWER'] as const;
export type RoleInGroup = (typeof ROLES_IN_GROUP)[number];

/**
 * Groups (Profile-Daten + Verification + Geo)
 * Ersetzt schrittweise producer_profiles / consumer_profiles / municipal_profiles (Welle 7)
 */
export const groups = pgTable('groups', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  type: varchar('type', { length: 16 }).$type<GroupType>().notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).unique(),
  description: text('description'),
  address: text('address'),
  city: varchar('city', { length: 128 }),
  postalCode: varchar('postal_code', { length: 16 }),
  country: varchar('country', { length: 2 }).notNull().default('DE'),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  subcategory: varchar('subcategory', { length: 32 }).$type<BusinessSubcategory>(),
  taxId: varchar('tax_id', { length: 32 }),
  businessRegistration: varchar('business_registration', { length: 64 }),
  isVerified: boolean('is_verified').notNull().default(false),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  verifiedBy: bigint('verified_by', { mode: 'number' }).references(() => users.id),
  isActive: boolean('is_active').notNull().default(true),
  isPublic: boolean('is_public').notNull().default(true),
  coverImage: text('cover_image'),
  profileImage: text('profile_image'),
  memberCount: integer('member_count').notNull().default(0),
  productCount: integer('product_count').notNull().default(0),
  totalSalesCents: bigint('total_sales_cents', { mode: 'number' }).notNull().default(0),
  ratingAvg: real('rating_avg'),
  ratingCount: integer('rating_count').notNull().default(0),
  metadata: jsonb('metadata').notNull().default({}),
  createdBy: bigint('created_by', { mode: 'number' }).references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  typeIdx: index('idx_groups_type').on(t.type),
  subcategoryIdx: index('idx_groups_subcategory').on(t.subcategory),
  cityIdx: index('idx_groups_city').on(t.city),
  isVerifiedIdx: index('idx_groups_is_verified').on(t.isVerified),
  slugIdx: uniqueIndex('idx_groups_slug').on(t.slug),
}));

/**
 * User-Groups (Many-to-Many Memberships)
 * - role_in_group: OWNER | STAFF | MEMBER | VIEWER
 * - is_primary: genau 1 pro User (DB-Constraint via partial unique index)
 */
export const userGroups = pgTable('user_groups', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  groupId: bigint('group_id', { mode: 'number' }).notNull().references(() => groups.id, { onDelete: 'cascade' }),
  roleInGroup: varchar('role_in_group', { length: 16 }).$type<RoleInGroup>().notNull().default('MEMBER'),
  isPrimary: boolean('is_primary').notNull().default(false),
  invitedBy: bigint('invited_by', { mode: 'number' }).references(() => users.id),
  invitationAcceptedAt: timestamp('invitation_accepted_at', { withTimezone: true }),
  joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  userIdGroupIdIdx: uniqueIndex('idx_user_groups_user_group').on(t.userId, t.groupId),
  userIdIdx: index('idx_user_groups_user_id').on(t.userId),
  groupIdIdx: index('idx_user_groups_group_id').on(t.groupId),
  primaryIdx: index('idx_user_groups_primary').on(t.userId, t.isPrimary),
}));

/**
 * Group-Invitations (Team-Recruiting per E-Mail)
 */
export const groupInvitations = pgTable('group_invitations', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  groupId: bigint('group_id', { mode: 'number' }).notNull().references(() => groups.id, { onDelete: 'cascade' }),
  email: varchar('email', { length: 255 }).notNull(),
  roleInGroup: varchar('role_in_group', { length: 16 }).$type<RoleInGroup>().notNull().default('MEMBER'),
  token: varchar('token', { length: 128 }).notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  invitedBy: bigint('invited_by', { mode: 'number' }).notNull().references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  tokenIdx: uniqueIndex('idx_group_invitations_token').on(t.token),
  emailIdx: index('idx_group_invitations_email').on(t.email),
  groupIdIdx: index('idx_group_invitations_group_id').on(t.groupId),
}));

// Group-Type-Exports
export type Group = typeof groups.$inferSelect;
export type NewGroup = typeof groups.$inferInsert;
export type UserGroup = typeof userGroups.$inferSelect;
export type NewUserGroup = typeof userGroups.$inferInsert;
export type GroupInvitation = typeof groupInvitations.$inferSelect;
export type NewGroupInvitation = typeof groupInvitations.$inferInsert;

// ─── Catalog: Products + Offers (Welle 2, ADR-0007-Rev1) ──────

/**
 * Product-Categories
 */
export const PRODUCT_CATEGORIES = [
  'GEMUESE',
  'OBST',
  'BROT',
  'MILCHPRODUKTE',
  'EIER',
  'FLEISCH',
  'FISCH',
  'MOEBEL',
  'WERKZEUG',
  'HOLZPRODUKTE',
  'METALLPRODUKTE',
  'TEXTILIEN',
  'HAUSVERWALTUNG_SERVICE',
  'GASTRO',
  'GESUNDHEIT',
  'BILDUNG',
  'SONSTIGE',
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

/**
 * Product-Units
 */
export const PRODUCT_UNITS = ['kg', 'liter', 'stueck', 'bund', 'karton', 'portion', 'stunde', 'qm'] as const;
export type ProductUnit = (typeof PRODUCT_UNITS)[number];

/**
 * Products (1:n zu groups)
 */
export const products = pgTable('products', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  groupId: bigint('group_id', { mode: 'number' }).notNull().references(() => groups.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).unique(),
  description: text('description'),
  category: varchar('category', { length: 64 }).$type<ProductCategory>().notNull(),
  unit: varchar('unit', { length: 32 }).$type<ProductUnit>().notNull().default('stueck'),
  priceCents: bigint('price_cents', { mode: 'number' }).notNull(),
  currency: varchar('currency', { length: 3 }).notNull().default('EUR'),
  stockQuantity: integer('stock_quantity').notNull().default(0),
  minOrderQuantity: integer('min_order_quantity').notNull().default(1),
  maxOrderQuantity: integer('max_order_quantity'),
  imageUrl: text('image_url'),
  isOrganic: boolean('is_organic').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  viewCount: integer('view_count').notNull().default(0),
  orderCount: integer('order_count').notNull().default(0),
  metadata: jsonb('metadata').notNull().default({}),
  createdBy: bigint('created_by', { mode: 'number' }).notNull().references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  groupIdIdx: index('idx_products_group_id').on(t.groupId),
  categoryIdx: index('idx_products_category').on(t.category),
  isActiveIdx: index('idx_products_is_active').on(t.isActive),
}));

export const OFFER_STATUSES = ['AVAILABLE', 'RESERVED', 'SOLD_OUT', 'EXPIRED'] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

/**
 * Offers (Verfügbarkeits-Zeitfenster für Products)
 */
export const offers = pgTable('offers', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  productId: bigint('product_id', { mode: 'number' }).notNull().references(() => products.id, { onDelete: 'cascade' }),
  availableFrom: timestamp('available_from', { withTimezone: true }).notNull(),
  availableUntil: timestamp('available_until', { withTimezone: true }),
  quantity: integer('quantity').notNull(),
  reservedQuantity: integer('reserved_quantity').notNull().default(0),
  status: varchar('status', { length: 16 }).$type<OfferStatus>().notNull().default('AVAILABLE'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  productIdIdx: index('idx_offers_product_id').on(t.productId),
  statusIdx: index('idx_offers_status').on(t.status),
}));

// Type-Exports
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Offer = typeof offers.$inferSelect;
export type NewOffer = typeof offers.$inferInsert;

// ─── Reviews (Welle 7 Plan 02) ────────────────────────

/**
 * Produkt-Bewertungen von Consumern.
 * - 1-5 Sterne (rating SMALLINT mit CHECK-Constraint)
 * - Nur für Käufer (Order-ID FK, "verified purchase")
 * - 1 Review pro (product, user, order)-Kombination (UNIQUE INDEX)
 * - soft-delete via deletedAt
 */
export const reviews = pgTable('reviews', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  productId: bigint('product_id', { mode: 'number' }).notNull().references(() => products.id, { onDelete: 'cascade' }),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  orderId: bigint('order_id', { mode: 'number' }).notNull().references(() => orders.id),
  rating: smallint('rating').notNull(),
  title: varchar('title', { length: 200 }),
  body: text('body'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  productIdx: index('idx_reviews_product_id').on(t.productId),
  userIdx: index('idx_reviews_user_id').on(t.userId),
  createdIdx: index('idx_reviews_created_at').on(t.createdAt),
}));

export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;

// ─── Review-Helpful-Votes (Welle 11 #11-8) ──────────────
export const reviewHelpfulVotes = pgTable('review_helpful_votes', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  reviewId: bigint('review_id', { mode: 'number' }).notNull().references(() => reviews.id, { onDelete: 'cascade' }),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  reviewIdx: index('idx_review_helpful_review').on(t.reviewId),
  userIdx: index('idx_review_helpful_user').on(t.userId),
  unique: uniqueIndex('uq_review_helpful_review_user').on(t.reviewId, t.userId),
}));

export type ReviewHelpfulVote = typeof reviewHelpfulVotes.$inferSelect;

// ─── Favorites (Welle 7 Plan 03) ────────────────────────

/**
 * User-Favoriten: speichert Groups + Products.
 * - target_type: 'group' | 'product'
 * - UNIQUE (user_id, target_type, target_id) verhindert Duplikate
 */
export const favorites = pgTable('favorites', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  targetType: varchar('target_type', { length: 16 }).notNull(),
  targetId: bigint('target_id', { mode: 'number' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  userIdx: index('idx_favorites_user_id').on(t.userId),
  targetIdx: index('idx_favorites_target').on(t.targetType, t.targetId),
}));

export type Favorite = typeof favorites.$inferSelect;
export type NewFavorite = typeof favorites.$inferInsert;

// ─── Order Status History (Welle 7 Plan 04) ─────────────────────

/**
 * Tracking aller Status-Übergänge einer Order.
 * Wird von orderService.applyOrderEvent befüllt.
 */
export const orderStatusHistory = pgTable('order_status_history', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  orderId: bigint('order_id', { mode: 'number' }).notNull().references(() => orders.id, { onDelete: 'cascade' }),
  status: varchar('status', { length: 32 }).notNull(),
  event: varchar('event', { length: 32 }).notNull(),
  actorId: bigint('actor_id', { mode: 'number' }).references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  orderIdx: index('idx_order_status_history_order_id').on(t.orderId, t.createdAt),
}));

export type OrderStatusHistory = typeof orderStatusHistory.$inferSelect;
export type NewOrderStatusHistory = typeof orderStatusHistory.$inferInsert;

// ─── In-App Notifications (Welle 8 Plan 02) ─────────────────────

/**
 * In-App-Benachrichtigungen (Bell-Icon + Dropdown).
 * - type: order_confirmed, order_ready, order_completed, order_canceled,
 *         payment_failed, new_message, new_order, system
 * - link: relative URL zur Detail-Page
 * - read_at: NULL = ungelesen
 */
export const notifications = pgTable('notifications', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 32 }).notNull(),
  title: varchar('title', { length: 200 }).notNull(),
  body: text('body'),
  link: varchar('link', { length: 500 }),
  icon: varchar('icon', { length: 64 }),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  userUnreadIdx: index('idx_notifications_user_unread').on(t.userId, t.createdAt),
  userAllIdx: index('idx_notifications_user_all').on(t.userId, t.createdAt),
}));

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;

// ─── Direct-Messages (Welle 4, Backlog #DM.1) ───────────────

/**
 * Message-Threads: 1-zu-1 zwischen 2 Usern.
 * - user_a_id < user_b_id (kanonische Reihenfolge, Unique-Constraint)
 * - last_message_at + preview werden via Trigger aktualisiert
 */
export const messageThreads = pgTable('message_threads', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userAId: bigint('user_a_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  userBId: bigint('user_b_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  subject: varchar('subject', { length: 200 }),
  lastMessageAt: timestamp('last_message_at', { withTimezone: true }),
  lastMessagePreview: text('last_message_preview'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  userAIdx: index('idx_message_threads_user_a').on(t.userAId),
  userBIdx: index('idx_message_threads_user_b').on(t.userBId),
  lastMessageAtIdx: index('idx_message_threads_last_message_at').on(t.lastMessageAt),
}));

/**
 * Messages: einzelne Nachrichten in einem Thread.
 * - read_at: NULL = ungelesen, sonst = gelesen
 * - soft-delete via deleted_at
 */
export const messages = pgTable('messages', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  threadId: bigint('thread_id', { mode: 'number' }).notNull().references(() => messageThreads.id, { onDelete: 'cascade' }),
  senderId: bigint('sender_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  readAt: timestamp('read_at', { withTimezone: true }),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  threadIdIdx: index('idx_messages_thread_id').on(t.threadId, t.createdAt),
  senderIdIdx: index('idx_messages_sender_id').on(t.senderId),
  unreadIdx: index('idx_messages_unread').on(t.threadId, t.readAt),
}));

// Type-Exports
export type MessageThread = typeof messageThreads.$inferSelect;
export type NewMessageThread = typeof messageThreads.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;

// ─── Cart + Orders + Payments (Welle 5 Plan 04) ───────────────

export const CART_STATUSES = ['ACTIVE', 'CONVERTED', 'ABANDONED'] as const;
export type CartStatus = (typeof CART_STATUSES)[number];

export const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELED', 'REFUNDED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/**
 * Carts: DB-persistenter Cart pro User.
 * - Single-Producer pro Cart (1 cart = 1 group = 1 order)
 * - Unique-Index: nur 1 ACTIVE cart pro user
 * - status: ACTIVE | CONVERTED (nach Checkout) | ABANDONED (clear)
 */
export const carts = pgTable('carts', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  groupId: bigint('group_id', { mode: 'number' }).notNull().references(() => groups.id, { onDelete: 'cascade' }),
  status: varchar('status', { length: 16 }).$type<CartStatus>().notNull().default('ACTIVE'),
  convertedToOrderId: bigint('converted_to_order_id', { mode: 'number' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  groupIdIdx: index('idx_carts_group_id').on(t.groupId),
  userIdIdx: index('idx_user_id_idx').on(t.userId),
}));

/**
 * Cart-Items: Items im Cart mit Preis-Snapshot.
 * - 1 Item pro (cart, product) — UPDATE inkrementiert quantity
 * - unit_price_cents ist SNAPSHOT (Preis zum Zeitpunkt des Add)
 */
export const cartItems = pgTable('cart_items', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  cartId: bigint('cart_id', { mode: 'number' }).notNull().references(() => carts.id, { onDelete: 'cascade' }),
  productId: bigint('product_id', { mode: 'number' }).notNull().references(() => products.id, { onDelete: 'cascade' }),
  quantity: integer('quantity').notNull(),
  unitPriceCents: bigint('unit_price_cents', { mode: 'number' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  productIdIdx: index('idx_cart_items_product_id').on(t.productId),
}));

/**
 * Orders: Bestellung mit Status-State-Machine.
 * - PENDING → CONFIRMED → PREPARING → READY → COMPLETED
 * - CANCELED + REFUNDED sind terminal
 * - stripe_payment_intent_id ist UNIQUE (Idempotency für Stripe-Webhooks)
 */
export const orders = pgTable('orders', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  consumerId: bigint('consumer_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'restrict' }),
  groupId: bigint('group_id', { mode: 'number' }).notNull().references(() => groups.id, { onDelete: 'restrict' }),
  status: varchar('status', { length: 32 }).$type<OrderStatus>().notNull().default('PENDING'),
  subtotalCents: bigint('subtotal_cents', { mode: 'number' }).notNull(),
  platformFeeCents: bigint('platform_fee_cents', { mode: 'number' }).notNull(),
  totalCents: bigint('total_cents', { mode: 'number' }).notNull(),
  currency: varchar('currency', { length: 3 }).notNull().default('EUR'),
  stripePaymentIntentId: text('stripe_payment_intent_id').unique(),
  billingAddress: jsonb('billing_address').$type<{
    name: string;
    street: string;
    city: string;
    zip: string;
    country: string;
  }>().notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  canceledAt: timestamp('canceled_at', { withTimezone: true }),
}, (t) => ({
  consumerIdIdx: index('idx_orders_consumer_id').on(t.consumerId),
  groupIdIdx: index('idx_orders_group_id').on(t.groupId),
  statusIdx: index('idx_orders_status').on(t.status),
  stripePiIdx: index('idx_orders_stripe_pi_id').on(t.stripePaymentIntentId),
  createdAtIdx: index('idx_orders_created_at').on(t.createdAt),
}));

/**
 * Order-Items: Snapshot der Produkt-Daten zum Bestellzeitpunkt.
 */
export const orderItems = pgTable('order_items', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  orderId: bigint('order_id', { mode: 'number' }).notNull().references(() => orders.id, { onDelete: 'cascade' }),
  productId: bigint('product_id', { mode: 'number' }).notNull().references(() => products.id, { onDelete: 'restrict' }),
  productName: text('product_name').notNull(),
  quantity: integer('quantity').notNull(),
  unitPriceCents: bigint('unit_price_cents', { mode: 'number' }).notNull(),
  totalCents: bigint('total_cents', { mode: 'number' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  orderIdIdx: index('idx_order_items_order_id').on(t.orderId),
  productIdIdx: index('idx_order_items_product_id').on(t.productId),
}));

/**
 * Payments: Stripe-PaymentIntent-Tracking.
 */
export const payments = pgTable('payments', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  orderId: bigint('order_id', { mode: 'number' }).notNull().references(() => orders.id, { onDelete: 'cascade' }),
  stripePaymentIntentId: text('stripe_payment_intent_id').notNull().unique(),
  amountCents: bigint('amount_cents', { mode: 'number' }).notNull(),
  currency: varchar('currency', { length: 3 }).notNull().default('EUR'),
  status: varchar('status', { length: 32 }).$type<PaymentStatus>().notNull(),
  stripeChargeId: text('stripe_charge_id'),
  failureMessage: text('failure_message'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  orderIdIdx: index('idx_payments_order_id').on(t.orderId),
}));

/**
 * Stripe-Webhook-Events: Idempotency-Cache für Stripe-Webhooks.
 * - eventId ist UNIQUE (Stripe sendet gleiche Events mehrfach)
 * - Wir verarbeiten jedes Event nur 1x
 */
export const stripeWebhookEvents = pgTable('stripe_webhook_events', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  eventId: text('event_id').notNull().unique(),
  eventType: varchar('event_type', { length: 64 }).notNull(),
  payload: jsonb('payload').notNull(),
  processedAt: timestamp('processed_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  eventTypeIdx: index('idx_stripe_webhook_events_type').on(t.eventType),
}));

// Type-Exports
export type Cart = typeof carts.$inferSelect;
export type NewCart = typeof carts.$inferInsert;
export type CartItem = typeof cartItems.$inferSelect;
export type NewCartItem = typeof cartItems.$inferInsert;
export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type NewOrderItem = typeof orderItems.$inferInsert;
export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
export type StripeWebhookEvent = typeof stripeWebhookEvents.$inferSelect;
export type NewStripeWebhookEvent = typeof stripeWebhookEvents.$inferInsert;

// ─── Pickup-Locations + Slots (Welle 5 Plan 06) ─────────────────

/**
 * Pickup-Locations: Abholstandorte einer Group.
 * - Group-scoped (jede BUSINESS-Group kann 0..N Locations haben)
 * - Geokoordinaten für Map-Display
 * - is_active: soft-disable ohne Löschen
 */
export const pickupLocations = pgTable('pickup_locations', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  groupId: bigint('group_id', { mode: 'number' }).notNull().references(() => groups.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 128 }).notNull(),
  addressStreet: varchar('address_street', { length: 255 }).notNull(),
  addressCity: varchar('address_city', { length: 128 }).notNull(),
  addressZip: varchar('address_zip', { length: 16 }).notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  groupIdIdx: index('idx_pickup_locations_group_id').on(t.groupId),
  activeIdx: index('idx_pickup_locations_active').on(t.groupId, t.isActive),
}));

/**
 * Pickup-Slots: Zeitfenster pro Pickup-Location.
 * - capacity: max gleichzeitig abholbare Consumer
 * - reserved_count: aktuell reservierte Plätze
 */
export const pickupSlots = pgTable('pickup_slots', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  pickupLocationId: bigint('pickup_location_id', { mode: 'number' }).notNull().references(() => pickupLocations.id, { onDelete: 'cascade' }),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  capacity: integer('capacity').notNull().default(10),
  reservedCount: integer('reserved_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  locationIdIdx: index('idx_pickup_slots_location_id').on(t.pickupLocationId),
  startsAtIdx: index('idx_pickup_slots_starts_at').on(t.startsAt),
}));

export type PickupLocation = typeof pickupLocations.$inferSelect;
export type NewPickupLocation = typeof pickupLocations.$inferInsert;
export type PickupSlot = typeof pickupSlots.$inferSelect;
export type NewPickupSlot = typeof pickupSlots.$inferInsert;

// ─── Push Subscriptions (Welle 4 Plan 05) ───────────────────────

/**
 * Web-Push subscriptions (VAPID).
 * - endpoint is UNIQUE (one browser endpoint → one row)
 * - enabled=false: keep row but skip on send
 * - 410/404 from push service → row deleted (auto-cleanup)
 */
export const pushSubscriptions = pgTable('push_subscriptions', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  endpoint: text('endpoint').notNull().unique(),
  p256dh: text('p256dh').notNull(),
  auth: text('auth').notNull(),
  userAgent: text('user_agent'),
  language: varchar('language', { length: 8 }).notNull().default('de'),
  enabled: boolean('enabled').notNull().default(true),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  userIdIdx: index('idx_push_subscriptions_user_id').on(t.userId),
}));

export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export type NewPushSubscription = typeof pushSubscriptions.$inferInsert;

// ─── Beta Signups (Welle 6 Plan 03/04) ──────────────────────────

export const BETA_SIGNUP_STATUSES = ['PENDING', 'CONTACTED', 'CONVERTED', 'REJECTED'] as const;
export type BetaSignupStatus = (typeof BETA_SIGNUP_STATUSES)[number];

export const betaSignups = pgTable('beta_signups', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  email: varchar('email', { length: 255 }).notNull(),
  name: varchar('name', { length: 128 }),
  roleInterest: varchar('role_interest', { length: 32 }).notNull().default('CONSUMER'),
  message: text('message'),
  status: varchar('status', { length: 32 }).$type<BetaSignupStatus>().notNull().default('PENDING'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  emailIdx: index('idx_beta_signups_email').on(t.email),
  statusIdx: index('idx_beta_signups_status').on(t.status),
}));

export type BetaSignup = typeof betaSignups.$inferSelect;

/**
 * Newsletter-Subscribers (Welle 11 #11-5)
 * Double-Opt-In Flow: PENDING → (verify email) → VERIFIED → (unsubscribe) → UNSUBSCRIBED
 */
export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  locale: varchar('locale', { length: 5 }).notNull().default('de'),
  status: varchar('status', { length: 20 }).$type<NewsletterStatus>().notNull().default('PENDING'),
  verifyToken: varchar('verify_token', { length: 64 }).notNull().unique(),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  unsubscribedAt: timestamp('unsubscribed_at', { withTimezone: true }),
  source: varchar('source', { length: 50 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  statusIdx: index('idx_newsletter_status').on(t.status),
  tokenIdx: index('idx_newsletter_token').on(t.verifyToken),
}));

export type NewsletterStatus = 'PENDING' | 'VERIFIED' | 'UNSUBSCRIBED';
export type NewsletterSubscriber = typeof newsletterSubscribers.$inferSelect;
export type NewNewsletterSubscriber = typeof newsletterSubscribers.$inferInsert;

/**
 * Activity-Events (Welle 11 #11-9) — chronologischer Producer-Group-Feed.
 *
 * Event-Typen:
 *   - product_created, product_updated
 *   - review_received
 *   - order_received
 *   - milestone_orders_100, milestone_reviews_50
 *
 * Dedupe via dedupe_key (eindeutig pro (group, type, dedupe_key)).
 */
export const activityEvents = pgTable('activity_events', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  groupId: bigint('group_id', { mode: 'number' })
    .notNull()
    .references(() => groups.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 50 }).notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
  dedupeKey: varchar('dedupe_key', { length: 100 }),
  visibility: varchar('visibility', { length: 20 })
    .$type<ActivityVisibility>()
    .notNull()
    .default('PUBLIC'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  groupCreatedIdx: index('idx_activity_group_created').on(t.groupId, t.createdAt),
  dedupeIdx: uniqueIndex('idx_activity_dedupe')
    .on(t.groupId, t.type, t.dedupeKey)
    .where(sql`${t.dedupeKey} IS NOT NULL`),
}));

export type ActivityVisibility = 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE';
export type ActivityEvent = typeof activityEvents.$inferSelect;
export type NewActivityEvent = typeof activityEvents.$inferInsert;
export type ActivityType =
  | 'product_created'
  | 'product_updated'
  | 'review_received'
  | 'order_received'
  | 'milestone_orders_100'
  | 'milestone_reviews_50';
export type NewBetaSignup = typeof betaSignups.$inferInsert;

// ─── Platform Settings + Media (Welle 6 Plan 03) ─────────────

export const platformSettings = pgTable('platform_settings', {
  key: varchar('key', { length: 64 }).primaryKey(),
  value: jsonb('value').notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const mediaAssets = pgTable('media_assets', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  filename: text('filename').notNull(),
  originalName: text('original_name'),
  mime: varchar('mime', { length: 64 }).notNull(),
  sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
  storagePath: text('storage_path').notNull(),
  bucket: varchar('bucket', { length: 64 }).notNull().default('default'),
  ownerId: bigint('owner_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  bucketIdx: index('idx_media_assets_bucket').on(t.bucket),
  ownerIdx: index('idx_media_assets_owner').on(t.ownerId),
  createdIdx: index('idx_media_assets_created').on(t.createdAt),
}));

export type PlatformSetting = typeof platformSettings.$inferSelect;
export type MediaAsset = typeof mediaAssets.$inferSelect;
export type NewMediaAsset = typeof mediaAssets.$inferInsert;

// ─── Digital Dorflife — User-Administration (Welle 10) ──────────

/**
 * Audit-Log: Append-only, immutable.
 * Wer hat wann was geändert (Role, Status, Pilot, Edge-Node, etc.).
 */
export const auditLog = pgTable('audit_log', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  actorId: bigint('actor_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null' }),
  actorEmail: varchar('actor_email', { length: 255 }),
  action: varchar('action', { length: 64 }).notNull(),
  targetType: varchar('target_type', { length: 64 }).notNull(),
  targetId: varchar('target_id', { length: 64 }),
  metadata: jsonb('metadata').notNull().default({}),
  ipAddress: varchar('ip_address', { length: 64 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  actorIdx: index('idx_audit_actor').on(t.actorId),
  actionIdx: index('idx_audit_action').on(t.action),
  targetIdx: index('idx_audit_target').on(t.targetType, t.targetId),
  createdIdx: index('idx_audit_created_at').on(t.createdAt),
}));

export type AuditLogEntry = typeof auditLog.$inferSelect;
export type NewAuditLogEntry = typeof auditLog.$inferInsert;

/**
 * Pilot-Region: Eine Kommune registriert sich als Pilot für Digital Dorflife.
 * Status-Workflow: PENDING → APPROVED → ACTIVE → ARCHIVED.
 */
export const PILOT_STATUSES = ['PENDING', 'APPROVED', 'ACTIVE', 'ARCHIVED'] as const;
export type PilotStatus = (typeof PILOT_STATUSES)[number];

export const pilotRegions = pgTable('pilot_regions', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  municipalUserId: bigint('municipal_user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 128 }).notNull(),
  slug: varchar('slug', { length: 64 }).notNull().unique(),
  state: varchar('state', { length: 8 }).notNull().default('BW'),
  population: integer('population'),
  areaKm2: real('area_km2'),
  status: varchar('status', { length: 32 }).$type<PilotStatus>().notNull().default('PENDING'),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  approvedBy: bigint('approved_by', { mode: 'number' }).references(() => users.id, { onDelete: 'set null' }),
  goLiveAt: timestamp('go_live_at', { withTimezone: true }),
  notes: text('notes'),
  dataResidency: boolean('data_residency').notNull().default(true),
  offlineGuaranteeHours: integer('offline_guarantee_hours').notNull().default(48),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  muniActiveIdx: uniqueIndex('uq_pilot_muni_active').on(t.municipalUserId).where(sql`${t.deletedAt} IS NULL`),
  statusIdx: index('idx_pilot_status').on(t.status).where(sql`${t.deletedAt} IS NULL`),
  slugIdx: index('idx_pilot_slug').on(t.slug),
}));

export type PilotRegion = typeof pilotRegions.$inferSelect;
export type NewPilotRegion = typeof pilotRegions.$inferInsert;

/**
 * Edge-Node: Edge-Cloud-Server im Dorf.
 * 3 Typen: LEAF (Straßenlaterne), CLUSTER_HEAD (Hofladen), MUNICIPAL (Rathaus).
 * Heartbeat-System für 48h-Offline-Garantie.
 */
export const EDGE_NODE_TYPES = ['LEAF', 'CLUSTER_HEAD', 'MUNICIPAL'] as const;
export type EdgeNodeType = (typeof EDGE_NODE_TYPES)[number];
export const EDGE_NODE_STATUSES = ['OK', 'DEGRADED', 'OFFLINE', 'UNKNOWN'] as const;
export type EdgeNodeStatus = (typeof EDGE_NODE_STATUSES)[number];

export const edgeNodes = pgTable('edge_nodes', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  pilotRegionId: bigint('pilot_region_id', { mode: 'number' }).notNull().references(() => pilotRegions.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 128 }).notNull(),
  nodeType: varchar('node_type', { length: 32 }).$type<EdgeNodeType>().notNull(),
  hardwareId: varchar('hardware_id', { length: 128 }),
  ipAddress: varchar('ip_address', { length: 64 }),
  macAddress: varchar('mac_address', { length: 32 }),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  address: text('address'),
  lastHeartbeatAt: timestamp('last_heartbeat_at', { withTimezone: true }),
  lastHeartbeatStatus: varchar('last_heartbeat_status', { length: 32 }).$type<EdgeNodeStatus>().default('UNKNOWN'),
  firmwareVersion: varchar('firmware_version', { length: 32 }),
  storageGb: integer('storage_gb'),
  ramMb: integer('ram_mb'),
  isActive: boolean('is_active').notNull().default(true),
  commissionedAt: timestamp('commissioned_at', { withTimezone: true }),
  decommissionedAt: timestamp('decommissioned_at', { withTimezone: true }),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  pilotIdx: index('idx_edge_pilot').on(t.pilotRegionId).where(sql`${t.deletedAt} IS NULL`),
  typeIdx: index('idx_edge_type').on(t.nodeType).where(sql`${t.deletedAt} IS NULL`),
  heartbeatIdx: index('idx_edge_heartbeat').on(t.lastHeartbeatAt),
  activeIdx: index('idx_edge_active').on(t.isActive).where(sql`${t.deletedAt} IS NULL`),
}));

export type EdgeNode = typeof edgeNodes.$inferSelect;
export type NewEdgeNode = typeof edgeNodes.$inferInsert;

/**
 * User-Status-History: Append-only Status-Übergänge.
 * Wird getriggert von user.status_change Aktionen.
 */
export const USER_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED', 'ARCHIVED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const userStatusHistory = pgTable('user_status_history', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  fromStatus: varchar('from_status', { length: 32 }),
  toStatus: varchar('to_status', { length: 32 }).notNull(),
  reason: text('reason'),
  changedBy: bigint('changed_by', { mode: 'number' }).references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  userIdx: index('idx_ush_user').on(t.userId, t.createdAt),
  changedIdx: index('idx_ush_changed').on(t.changedBy),
}));

export type UserStatusHistoryEntry = typeof userStatusHistory.$inferSelect;
export type NewUserStatusHistoryEntry = typeof userStatusHistory.$inferInsert;
