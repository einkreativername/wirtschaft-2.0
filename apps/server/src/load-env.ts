import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';

/**
 * Lädt lokale Env-Dateien für `pnpm dev`.
 * Reihenfolge: apps/server/.env, danach die Root-.env.development.
 * Bereits gesetzte Variablen bleiben (Railway, Shell, Tests).
 * In production und test passiert nichts — dort kommt die Env von aussen.
 */
export function loadDevEnv(cwd = process.cwd()): string[] {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  if (nodeEnv === 'production' || nodeEnv === 'test') return [];

  const candidates = [
    resolve(cwd, '.env'),
    resolve(cwd, '../../.env.development'),
  ];
  const loaded: string[] = [];
  for (const path of candidates) {
    if (!existsSync(path)) continue;
    config({ path, override: false });
    loaded.push(path);
  }
  return loaded;
}

loadDevEnv();
