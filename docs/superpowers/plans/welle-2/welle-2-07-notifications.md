# Welle 2 Plan 07: Modul notifications (Email + In-App)

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 2 Tage
> **Spec:** `docs/superpowers/specs/welle-2/README.md` (Modul 7)

## Goal

`notifications`-Modul: Email-Versand (nodemailer) + In-App-Notification-Storage.

## Architecture

```
src/modules/notifications/
├── emailService.ts       # SMTP-Versand
├── inAppService.ts       # DB-Storage, Webapp-Polling
├── errors.ts
└── __tests__/
```

## Task 1: Schema + Migrationen

**Files:**
- Create: `src/db/schema-notifications.ts`
- Create: `migrations/0018_messaging_verifications.sql` (AI-Optin)
- Create: `migrations/0019_notifications.sql` (In-App)
- Create: `migrations/0020_email_verification_tokens.sql`

**notifications-Schema:**
```typescript
export const notifications = pgTable('notifications', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 64 }).notNull(), // 'order_confirmed', 'order_ready', etc.
  title: varchar('title', { length: 255 }).notNull(),
  message: text('message').notNull(),
  data: jsonb('data'),
  priority: varchar('priority', { length: 16 }).notNull().default('medium'),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  userUnreadIdx: index('idx_notifications_user_unread').on(t.userId, t.readAt),
}));
```

## Task 2: emailService (SMTP via nodemailer)

**Files:**
- Create: `src/modules/notifications/emailService.ts`
- Create: `src/modules/notifications/__tests__/emailService.test.ts`

**emailService.ts (Skizze):**
```typescript
import nodemailer from 'nodemailer';

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST) return null; // Dev-Mode: skip
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    auth: { user: process.env.SMTP_USER!, pass: process.env.SMTP_PASSWORD! },
  });
  return transporter;
}

export const emailService = {
  async sendVerificationEmail(email: string, firstName: string, verificationToken: string) {
    const t = getTransporter();
    if (!t) {
      console.log(`📧 Skipped (no SMTP): verification email to ${email}`);
      return { skipped: true };
    }
    const url = `${process.env.APP_URL}/auth/verify-email?token=${verificationToken}`;
    return t.sendMail({
      from: process.env.SMTP_FROM!,
      to: email,
      subject: 'Bestätige deine E-Mail-Adresse',
      html: `<p>Hallo ${firstName},</p><p>Bitte bestätige: <a href="${url}">${url}</a></p>`,
    });
  },

  async sendOrderConfirmation(userId: string, orderId: bigint) {
    // 1. Load user + order
    // 2. Send email
  },

  async sendOrderReady(userId: string, orderId: bigint) {
    // Notify consumer that order is ready for pickup
  },

  async sendPickupSlotAssigned(userId: string, slotId: bigint) {
    // ...
  },
};
```

**Tests:**
- sendVerificationEmail: skipped if no SMTP
- sendVerificationEmail: uses transporter if SMTP configured
- sendOrderConfirmation: includes order details in email

## Task 3: inAppService (DB-Storage + Read-Tracking)

**Files:**
- Create: `src/modules/notifications/inAppService.ts`
- Create: `src/modules/notifications/__tests__/inAppService.test.ts`

**inAppService.ts (Skizze):**
```typescript
export const inAppService = {
  async create(userId: string, type: NotificationType, title: string, message: string, data?: any) {
    return db.insert(notifications).values({
      userId, type, title, message, data, priority: 'medium',
    }).returning();
  },

  async listForUser(userId: string, opts: { limit?: number; unreadOnly?: boolean }) {
    // IDOR-safe (always filtered by userId)
    const where = and(
      eq(notifications.userId, userId),
      opts.unreadOnly ? isNull(notifications.readAt) : undefined
    );
    return db.select().from(notifications)
      .where(where)
      .orderBy(desc(notifications.createdAt))
      .limit(opts.limit ?? 50);
  },

  async markAsRead(userId: string, notificationId: bigint) {
    // IDOR: only own notifications
    await db.update(notifications)
      .set({ readAt: new Date() })
      .where(and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, userId)
      ));
  },

  async markAllAsRead(userId: string) {
    await db.update(notifications)
      .set({ readAt: new Date() })
      .where(and(
        eq(notifications.userId, userId),
        isNull(notifications.readAt)
      ));
  },

  async getUnreadCount(userId: string) {
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
    return count;
  },
};
```

## Task 4: Routes

**Files:**
- Create: `src/routes/notifications.ts`
- Tests

**routes/notifications.ts:**
- GET /api/notifications (auth) — list current user
- PATCH /api/notifications/:id/read (auth) — mark as read
- PATCH /api/notifications/read-all (auth) — mark all as read
- GET /api/notifications/unread-count (auth) — badge count

## Definition of Done

- [ ] 3 Migrationen (0018-0020)
- [ ] 2 Services (email, inApp)
- [ ] Routes: ~4 Endpoints
- [ ] Tests: ≥ 80% Coverage
- [ ] Email funktioniert mit SMTP-Config (Dev: skip)
- [ ] In-App: IDOR-safe (immer userId-Filter)
- [ ] All Quality-Gates PASSED
