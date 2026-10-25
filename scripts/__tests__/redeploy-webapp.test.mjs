import assert from 'node:assert/strict';
import { chmod, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const source = join(repo, 'scripts/redeploy-webapp.sh');

async function harness(t, pulledEnv) {
  const dir = await mkdtemp(join(tmpdir(), 'wirtschaft-redeploy-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, 'scripts'), { recursive: true });
  await mkdir(join(dir, 'apps/webapp'), { recursive: true });
  await mkdir(join(dir, 'bin'));
  await cp(source, join(dir, 'scripts/redeploy-webapp.sh'));
  const log = join(dir, 'calls.log');
  const fake = join(dir, 'bin/vercel');
  await writeFile(fake, `#!/bin/bash\nprintf '%s\\n' "$*" >> "$CALL_LOG"\nif [ "$1 $2" = "env pull" ]; then printf '%s\\n' "$PULLED_ENV" > .env.production; fi\n`);
  await chmod(fake, 0o755);
  return { dir, log, env: { ...process.env, PATH: `${join(dir, 'bin')}:${process.env.PATH}`, CALL_LOG: log, PULLED_ENV: pulledEnv } };
}

function run(dir, env, url = 'https://api.staging.example') {
  return spawnSync('bash', [join(dir, 'scripts/redeploy-webapp.sh'), url], { cwd: dir, env, encoding: 'utf8' });
}

test('weist localhost im Argument vor jedem Vercel-Aufruf ab', async (t) => {
  const h = await harness(t, 'VITE_API_BASE=https://api.staging.example');
  const result = run(h.dir, h.env, 'http://localhost:3001');
  assert.equal(result.status, 1);
  await assert.rejects(readFile(h.log, 'utf8'));
});

test('bricht bei gezogenem localhost vor Build und Deploy ab', async (t) => {
  const h = await harness(t, 'VITE_API_BASE=http://localhost:3001');
  const result = run(h.dir, h.env);
  assert.equal(result.status, 1);
  const calls = await readFile(h.log, 'utf8');
  assert.match(calls, /env pull \.env\.production --environment=production --yes/);
  assert.doesNotMatch(calls, /build|deploy/);
  assert.doesNotMatch(result.stderr, /localhost:3001/);
});

test('zieht Production-ENV vor Build und deployed erst nach erfolgreicher Prüfung', async (t) => {
  const h = await harness(t, 'VITE_API_BASE=https://api.staging.example');
  const result = run(h.dir, h.env);
  assert.equal(result.status, 0, result.stderr);
  const calls = (await readFile(h.log, 'utf8')).trim().split('\n');
  assert.deepEqual(calls.map((line) => line.split(' ').slice(0, 2).join(' ')), [
    'env rm', 'env add', 'env pull', 'build --prod', 'deploy --prebuilt',
  ]);
});
