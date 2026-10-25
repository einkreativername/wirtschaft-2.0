import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadDevEnv } from '../load-env.js';

const MARKER = 'LOAD_ENV_TEST_MARKER';

describe('loadDevEnv', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalMarker = process.env[MARKER];
  const dirs: string[] = [];

  afterEach(() => {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    if (originalMarker === undefined) delete process.env[MARKER];
    else process.env[MARKER] = originalMarker;
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
    dirs.length = 0;
  });

  function makeServerDir(): { root: string; server: string } {
    const root = mkdtempSync(join(tmpdir(), 'wirtschaft-env-'));
    const server = join(root, 'apps', 'server');
    mkdirSync(server, { recursive: true });
    dirs.push(root);
    return { root, server };
  }

  it('loads the repo .env.development when apps/server/.env is missing', () => {
    const { root, server } = makeServerDir();
    writeFileSync(join(root, '.env.development'), `${MARKER}=from-development\n`);
    process.env.NODE_ENV = 'development';
    delete process.env[MARKER];

    const loaded = loadDevEnv(server);

    expect(loaded).toEqual([join(root, '.env.development')]);
    expect(process.env[MARKER]).toBe('from-development');
  });

  it('prefers apps/server/.env over the root development file', () => {
    const { root, server } = makeServerDir();
    writeFileSync(join(server, '.env'), `${MARKER}=from-dotenv\n`);
    writeFileSync(join(root, '.env.development'), `${MARKER}=from-development\n`);
    process.env.NODE_ENV = 'development';
    delete process.env[MARKER];

    loadDevEnv(server);

    expect(process.env[MARKER]).toBe('from-dotenv');
  });

  it('does not throw when no env file exists', () => {
    const { server } = makeServerDir();
    process.env.NODE_ENV = 'development';
    expect(loadDevEnv(server)).toEqual([]);
  });

  it('skips files in production so Railway env is left alone', () => {
    const { root, server } = makeServerDir();
    writeFileSync(join(server, '.env'), `${MARKER}=from-dotenv\n`);
    writeFileSync(join(root, '.env.development'), `${MARKER}=from-development\n`);
    process.env.NODE_ENV = 'production';
    delete process.env[MARKER];

    expect(loadDevEnv(server)).toEqual([]);
    expect(process.env[MARKER]).toBeUndefined();
  });
});
