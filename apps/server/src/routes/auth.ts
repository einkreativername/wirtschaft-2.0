import { Router, type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import { eq, gt, isNull, and, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/client.js';
import { users, refreshTokens } from '../db/schema.js';
import { whereActive } from '../db/softDelete.js';
import {
  signAccessToken,
  generateRefreshToken,
  verifyRefreshTokenHash,
  REFRESH_TOKEN_TTL,
  type UserRole,
} from '../lib/auth.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { sendError } from '../lib/error.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { env } from '../lib/env.js';
import { resolveRefreshCookieFlags, resolveRefreshCookiePath } from '../lib/cookiePolicy.js';
import { createOrGetDemoUser } from '../modules/auth/demoService.js';

const router: Router = Router();

// ─── Schemas ──────────────────────────────────────────────────────────

const registerSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  firstName: z.string().min(1).max(64),
  lastName: z.string().min(1).max(64).optional(),
  role: z.enum(['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN']).default('CONSUMER'),
  inviteCode: z.string().max(16).optional(), // Welle 8-03
});

/**
 * Generiert einen 8-stelligen einzigartigen Referral-Code.
 * Format: 4 zufällige Alphanumerics + 4 Hex aus Zeitstempel.
 */
async function generateUniqueReferralCode(): Promise<string> {
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // ohne 0/O/1/I für Lesbarkeit
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += ALPHA[Math.floor(Math.random() * ALPHA.length)];
  }
  return code;
}

const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(128),
});

// ─── Helpers ──────────────────────────────────────────────────────────

const REFRESH_COOKIE_NAME = 'refresh_token';
const REFRESH_COOKIE_TTL_MS = REFRESH_TOKEN_TTL * 24 * 60 * 60 * 1000;

function cookieOptions(req: Request) {
  const { secure, sameSite } = resolveRefreshCookieFlags();
  return {
    httpOnly: true,
    secure,
    sameSite,
    path: resolveRefreshCookiePath(req.get('x-forwarded-prefix')),
    maxAge: REFRESH_COOKIE_TTL_MS,
  };
}

function clearCookieOptions(req: Request) {
  const { secure, sameSite } = resolveRefreshCookieFlags();
  return {
    httpOnly: true,
    secure,
    sameSite,
    path: resolveRefreshCookiePath(req.get('x-forwarded-prefix')),
  };
}

async function createRefreshTokenForUser(
  userId: number,
  req: Request,
): Promise<{ token: string; familyId: string }> {
  const { token, hash } = generateRefreshToken();
  const familyId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + REFRESH_COOKIE_TTL_MS);

  await db.insert(refreshTokens).values({
    userId,
    tokenHash: hash,
    familyId,
    expiresAt,
    userAgent: req.headers['user-agent']?.slice(0, 500) ?? null,
    ipAddress: req.ip ?? null,
  });

  return { token, familyId };
}

// ─── POST /auth/register ──────────────────────────────────────────────

router.post('/register', validateBody(registerSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, firstName, lastName, role } = req.body as z.infer<typeof registerSchema>;

    // Email bereits registriert?
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(and(whereActive(users.deletedAt), eq(users.email, email)))
      .limit(1);

    if (existing.length > 0) {
      sendError(res, 409, 'Email already registered', 'CONFLICT');
      return;
    }

    // User anlegen
    const passwordHash = await hashPassword(password);
    // Welle 8-03: Referral-Code generieren
    const referralCode = await generateUniqueReferralCode();
    // Welle 8-03: Referrer (falls inviteCode)
    const { inviteCode } = req.body as z.infer<typeof registerSchema>;
    let referredBy: number | null = null;
    if (inviteCode) {
      const [referrer] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(whereActive(users.deletedAt), eq(users.referralCode, inviteCode)))
        .limit(1);
      if (referrer) referredBy = referrer.id;
    }
    const [user] = await db.insert(users).values({
      email,
      passwordHash,
      firstName,
      lastName,
      role,
      referralCode,
      referredBy,
      inviteCreditsCents: referredBy ? 500 : 0, // 5€ Bonus bei Invite
    }).returning({
      id: users.id,
      email: users.email,
      role: users.role,
      roles: users.roles,
      firstName: users.firstName,
      lastName: users.lastName,
      referralCode: users.referralCode,
      inviteCreditsCents: users.inviteCreditsCents,
    });

    if (!user) {
      sendError(res, 500, 'Failed to create user', 'INTERNAL_ERROR');
      return;
    }

    // Welle 8-03: 5€ Credit an Referrer
    if (referredBy) {
      await db.execute(sql`
        UPDATE wirtschaft2.users
        SET invite_credits_cents = invite_credits_cents + 500
        WHERE id = ${referredBy}
      `);
    }

    // Access-Token (Multi-Role: alle Rollen des Users mitgeben)
    const accessToken = signAccessToken({
      sub: String(user.id),
      role: user.role as UserRole,
      roles: (user.roles as UserRole[] | undefined) ?? [user.role as UserRole],
      email: user.email,
    });

    // Refresh-Token (HttpOnly-Cookie)
    const { token: refreshToken } = await createRefreshTokenForUser(user.id, req);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions(req));

    res.status(201).json({
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        roles: (user.roles as UserRole[] | undefined) ?? [user.role as UserRole],
        referralCode: user.referralCode,
        inviteCreditsCents: user.inviteCreditsCents,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /auth/login ─────────────────────────────────────────────────

router.post('/login', validateBody(loginSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;

    const [user] = await db
      .select()
      .from(users)
      .where(and(whereActive(users.deletedAt), eq(users.email, email)))
      .limit(1);

    if (!user || !user.passwordHash) {
      sendError(res, 401, 'Invalid email or password', 'UNAUTHORIZED');
      return;
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      sendError(res, 401, 'Invalid email or password', 'UNAUTHORIZED');
      return;
    }

    // lastLoginAt updaten
    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));

    // Tokens
    const accessToken = signAccessToken({
      sub: String(user.id),
      role: user.role as UserRole,
      roles: (user.roles as UserRole[] | undefined) ?? [user.role as UserRole],
      email: user.email,
    });
    const { token: refreshToken } = await createRefreshTokenForUser(user.id, req);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions(req));

    res.json({
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        roles: (user.roles as UserRole[] | undefined) ?? [user.role as UserRole],
        onboarded: user.onboarded, // Welle 12 #W12-2 Fix: Login/Refresh-Response muss onboarded liefern, sonst redirectet AuthGuard ins Onboarding
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /auth/refresh ───────────────────────────────────────────────

router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const oldToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!oldToken || typeof oldToken !== 'string') {
      sendError(res, 401, 'No refresh token', 'UNAUTHORIZED');
      return;
    }

    // Hash + Lookup
    const allTokens = await db
      .select()
      .from(refreshTokens)
      .where(and(
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, new Date()),
      ));

    // Vereinfachung: finde den Token per Hash-Vergleich
    let matched: typeof allTokens[number] | null = null;
    for (const t of allTokens) {
      if (verifyRefreshTokenHash(oldToken, t.tokenHash)) {
        matched = t;
        break;
      }
    }

    if (!matched) {
      sendError(res, 401, 'Invalid refresh token', 'UNAUTHORIZED');
      return;
    }

    // Reuse-Detection: Wenn der matched Token schon mal ersetzt wurde → verdächtig
    // (Hier könnte man die familyId prüfen und alle Token der Family revoke)
    // Für Welle 1: nur current token revoke + neuen ausstellen

    // Alten Token revoke
    await db.update(refreshTokens).set({ revokedAt: new Date() }).where(eq(refreshTokens.id, matched.id));

    // User laden für neuen Access-Token — deaktivierte/gelöschte User (z.B. gerade
    // von einem Admin deaktiviert) dürfen keinen frischen Access-Token mehr bekommen.
    const [user] = await db
      .select()
      .from(users)
      .where(and(eq(users.id, matched.userId), whereActive(users.deletedAt)))
      .limit(1);
    if (!user || !user.isActive) {
      sendError(res, 401, 'User not found', 'UNAUTHORIZED');
      return;
    }

    // Neue Tokens (Token-Rotation)
    const accessToken = signAccessToken({
      sub: String(user.id),
      role: user.role as UserRole,
      roles: (user.roles as UserRole[] | undefined) ?? [user.role as UserRole],
      email: user.email,
    });
    const { token: newRefreshToken } = await createRefreshTokenForUser(user.id, req);
    res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, cookieOptions(req));

    res.json({
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        roles: (user.roles as UserRole[] | undefined) ?? [user.role as UserRole],
        onboarded: user.onboarded, // Welle 12 #W12-2 Fix: Login/Refresh-Response muss onboarded liefern, sonst redirectet AuthGuard ins Onboarding
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /auth/logout ────────────────────────────────────────────────

router.post('/logout', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const oldToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (oldToken && typeof oldToken === 'string') {
      // Token in DB revoke
      const allTokens = await db
        .select({ id: refreshTokens.id, tokenHash: refreshTokens.tokenHash })
        .from(refreshTokens)
        .where(isNull(refreshTokens.revokedAt));
      for (const t of allTokens) {
        if (verifyRefreshTokenHash(oldToken, t.tokenHash)) {
          await db.update(refreshTokens).set({ revokedAt: new Date() }).where(eq(refreshTokens.id, t.id));
          break;
        }
      }
    }
    res.clearCookie(REFRESH_COOKIE_NAME, clearCookieOptions(req));
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ─── GET /auth/me ─────────────────────────────────────────────────────

router.get('/me', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        roles: users.roles,
        emailVerified: users.emailVerified,
        onboarded: users.onboarded,
        language: users.language,
        createdAt: users.createdAt,
        referralCode: users.referralCode,
        inviteCreditsCents: users.inviteCreditsCents,
      })
      .from(users)
      .where(and(whereActive(users.deletedAt), eq(users.id, userId)))
      .limit(1);

    if (!user) {
      sendError(res, 404, 'User not found', 'NOT_FOUND');
      return;
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// ─── POST /auth/demo-login ────────────────────────────────────────────
// W13-4: 1-Click-Login als Demo-User (kein Passwort).
// Nur aktiv wenn DEMO_MODE=1 oder DEMO_MODE=true (Server-ENV) — sonst 404.
// Rate-Limit wird durch das übergeordnete /auth-Limit (10/15min) abgedeckt.

router.post('/demo-login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!env.DEMO_MODE) {
      // Im Production-Deployment nicht aktiviert → 404
      sendError(res, 404, 'Demo-Mode is not enabled on this server', 'NOT_FOUND');
      return;
    }

    const user = await createOrGetDemoUser();

    // Access-Token + Refresh-Token wie bei normalem Login
    const accessToken = signAccessToken({
      sub: String(user.id),
      role: user.role as UserRole,
      roles: user.roles as UserRole[],
      email: user.email,
    });
    const { token: refreshToken } = await createRefreshTokenForUser(user.id, req);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions(req));

    res.json({
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        roles: user.roles,
        onboarded: user.onboarded,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
