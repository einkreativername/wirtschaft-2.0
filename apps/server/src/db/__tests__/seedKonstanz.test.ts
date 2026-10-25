import { afterAll, describe, expect, it } from 'vitest';
import { countKonstanzSeed, resetKonstanzSeed, seedKonstanz, KONSTANZ_SEED_PRODUCT_TOTAL } from '../seedKonstanz.js';

describe('seedKonstanz', () => {
  afterAll(async () => {
    await resetKonstanzSeed();
  });

  it('is idempotent: a second run does not insert duplicates', async () => {
    await resetKonstanzSeed();

    const first = await seedKonstanz();
    expect(first.users).toBe(10);
    expect(first.groups).toBe(8);
    expect(first.products).toBe(KONSTANZ_SEED_PRODUCT_TOTAL);
    expect(first.memberships).toBeGreaterThan(first.groups);

    const second = await seedKonstanz();
    const stored = await countKonstanzSeed();

    expect(second).toEqual(first);
    expect(stored).toEqual(first);
  });
});
