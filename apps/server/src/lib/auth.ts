import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

export type UserRole = 'CONSUMER' | 'PRODUCER' | 'MUNICIPAL' | 'ADMIN';

export interface JWTPayload {
  sub: string; // userId als String
  role: UserRole; // primary role (roles[0]) — für Backward-Compat
  roles: UserRole[]; // alle Rollen, die der User innehat
  email: string;
  iat?: number;
  exp?: number;
}

const ACCESS_TOKEN_TTL = '15m';
const SERVICE_TOKEN_TTL = '24h';
const REFRESH_TOKEN_TTL_DAYS = 30;

let cachedSecret: string | null = null;

/** Leere Strings zählen als nicht gesetzt, damit ein Alias greifen kann. */
function firstNonEmpty(...values: Array<string | undefined>): string | undefined {
  for (const value of values) {
    if (value !== undefined && value.length > 0) return value;
  }
  return undefined;
}

/**
 * Access-Token-Secret. Kanonisch ist JWT_SECRET.
 * JWT_ACCESS_SECRET bleibt als Alias gültig (ältere Doku und Railway-Setups).
 */
function resolveAccessSecret(): string | undefined {
  return firstNonEmpty(process.env.JWT_SECRET, process.env.JWT_ACCESS_SECRET);
}

function getSecret(): string {
  const secret = resolveAccessSecret();
  // Cache nur wiederverwenden, wenn der aufgelöste Wert noch derselbe ist.
  // Sonst bleibt ein früher gelesener JWT_SECRET hängen, obwohl die Env sich geändert hat.
  if (cachedSecret && secret === cachedSecret) return cachedSecret;
  if (!secret) {
    throw new Error('JWT_SECRET env var is required');
  }
  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 chars');
  }
  if (secret === 'dev-secret-DO-NOT-USE-IN-PROD' && process.env.NODE_ENV === 'production') {
    throw new Error('Default dev JWT_SECRET cannot be used in production');
  }
  cachedSecret = secret;
  return secret;
}

function getServiceSecret(): string {
  const secret = firstNonEmpty(
    process.env.JWT_REFRESH_SECRET,
    process.env.JWT_SECRET,
    process.env.JWT_ACCESS_SECRET,
  );
  if (!secret) {
    throw new Error('JWT_REFRESH_SECRET or JWT_SECRET required');
  }
  return secret;
}

/**
 * Signiert ein JWT-Access-Token (HS256, 15min TTL).
 * Setzt `roles = [role]` wenn nicht explizit übergeben (Backwards-Compat
 * für Code-Stellen, die nur die single-role Signatur aufrufen).
 */
export function signAccessToken(
  payload: Omit<JWTPayload, 'iat' | 'exp' | 'roles'> & { roles?: UserRole[] },
): string {
  const roles = payload.roles && payload.roles.length > 0 ? payload.roles : [payload.role];
  return jwt.sign(
    { ...payload, roles },
    getSecret(),
    { algorithm: 'HS256', expiresIn: ACCESS_TOKEN_TTL },
  );
}

/**
 * Verifiziert ein JWT-Token. Wirft bei ungültigem Token.
 * Backward-Compat: ältere Tokens (vor Multi-Role) haben nur `role`, kein `roles`.
 */
export function verifyAccessToken(token: string): JWTPayload {
  const decoded = jwt.verify(token, getSecret(), { algorithms: ['HS256'] }) as JWTPayload;
  if (!decoded.sub) {
    throw new Error('Token missing subject (sub)');
  }
  // Alte Tokens (nur `role`) → `roles = [role]`
  if (!decoded.roles || decoded.roles.length === 0) {
    decoded.roles = [decoded.role];
  }
  return decoded;
}

/**
 * Generiert ein zufälliges Refresh-Token (sichere Random-Bytes, Base64URL-kodiert).
 * Token selbst bleibt Client-side; nur SHA-256-Hash wird in DB gespeichert.
 */
export function generateRefreshToken(): { token: string; hash: string } {
  const token = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return { token, hash };
}

/**
 * Verifiziert ein Refresh-Token gegen einen gespeicherten Hash.
 * Constant-Time-Vergleich gegen Timing-Attacks.
 */
export function verifyRefreshTokenHash(token: string, expectedHash: string): boolean {
  const actualHash = crypto.createHash('sha256').update(token).digest('hex');
  if (actualHash.length !== expectedHash.length) return false;
  return crypto.timingSafeEqual(Buffer.from(actualHash), Buffer.from(expectedHash));
}

/**
 * Refresh-Token-TTL in Tagen
 */
export const REFRESH_TOKEN_TTL = REFRESH_TOKEN_TTL_DAYS;

/**
 * Service-Token (für Worker↔Server-Calls).
 * Format: "Bearer <jwt>" mit Scope-Whitelist.
 */
export interface ServiceTokenPayload {
  scope: string[];
  iat?: number;
  exp?: number;
}

export function signServiceToken(scopes: string[]): string {
  return jwt.sign({ scope: scopes }, getServiceSecret(), { algorithm: 'HS256', expiresIn: SERVICE_TOKEN_TTL });
}

export function verifyServiceToken(token: string, requiredScope: string): ServiceTokenPayload {
  const decoded = jwt.verify(token, getServiceSecret(), { algorithms: ['HS256'] }) as ServiceTokenPayload;
  if (!decoded.scope || !decoded.scope.includes(requiredScope)) {
    throw new Error(`Missing required scope: ${requiredScope}`);
  }
  return decoded;
}
