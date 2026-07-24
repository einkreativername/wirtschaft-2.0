/**
 * Platform settings (Welle 6 Plan 03)
 * Key-value JSON store with typed getters/setters.
 */
import { eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { platformSettings } from '../../db/schema.js';
import { BadRequestError } from '../../lib/error.js';

export interface PlatformSettingsMap {
  maintenanceMode: boolean;
  betaSignupActive: boolean;
  defaultProducerRadiusKm: number;
  welcomeMessage: string;
}

const DEFAULTS: PlatformSettingsMap = {
  maintenanceMode: false,
  betaSignupActive: true,
  defaultProducerRadiusKm: 50,
  welcomeMessage: 'Willkommen bei WIRtschaft!',
};

const KEYS = Object.keys(DEFAULTS) as Array<keyof PlatformSettingsMap>;

function coerceValue(key: keyof PlatformSettingsMap, raw: unknown): PlatformSettingsMap[typeof key] {
  if (key === 'maintenanceMode' || key === 'betaSignupActive') {
    return Boolean(raw) as PlatformSettingsMap[typeof key];
  }
  if (key === 'defaultProducerRadiusKm') {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 1 || n > 500) {
      throw new BadRequestError('defaultProducerRadiusKm must be 1–500');
    }
    return n as PlatformSettingsMap[typeof key];
  }
  // welcomeMessage
  return String(raw ?? '') as PlatformSettingsMap[typeof key];
}

export async function getAllSettings(): Promise<PlatformSettingsMap> {
  const rows = await db.select().from(platformSettings);
  const map = { ...DEFAULTS };
  for (const row of rows) {
    const key = row.key as keyof PlatformSettingsMap;
    if (KEYS.includes(key)) {
      try {
        (map as Record<string, unknown>)[key] = coerceValue(key, row.value);
      } catch {
        // keep default
      }
    }
  }
  return map;
}

export async function updateSettings(
  patch: Partial<PlatformSettingsMap>,
): Promise<PlatformSettingsMap> {
  for (const [k, v] of Object.entries(patch)) {
    if (!KEYS.includes(k as keyof PlatformSettingsMap)) {
      throw new BadRequestError(`Unknown setting: ${k}`);
    }
    const key = k as keyof PlatformSettingsMap;
    const value = coerceValue(key, v);
    await db
      .insert(platformSettings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: platformSettings.key,
        set: { value, updatedAt: new Date() },
      });
  }
  return getAllSettings();
}

/** Public-safe subset (no secrets) */
export async function getPublicSettings(): Promise<{
  maintenanceMode: boolean;
  betaSignupActive: boolean;
  welcomeMessage: string;
}> {
  const all = await getAllSettings();
  return {
    maintenanceMode: all.maintenanceMode,
    betaSignupActive: all.betaSignupActive,
    welcomeMessage: all.welcomeMessage,
  };
}
