import { afterEach, describe, expect, it } from 'vitest';
import { env, isEnabledFlag } from '../../lib/env.js';

describe('isEnabledFlag / DEMO_MODE', () => {
  const original = process.env.DEMO_MODE;

  afterEach(() => {
    if (original === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = original;
  });

  it.each(['1', 'true', 'TRUE', ' True '])('accepts %j', (value) => {
    expect(isEnabledFlag(value)).toBe(true);
    process.env.DEMO_MODE = value;
    expect(env.DEMO_MODE).toBe(true);
  });

  it.each(['0', 'false', 'yes', '2', ''])('rejects %j', (value) => {
    expect(isEnabledFlag(value)).toBe(false);
    process.env.DEMO_MODE = value;
    expect(env.DEMO_MODE).toBe(false);
  });

  it('is off when unset', () => {
    delete process.env.DEMO_MODE;
    expect(env.DEMO_MODE).toBe(false);
  });
});
