import { describe, it, expect } from 'vitest';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

// Set fake Stripe-Keys for the module-load
process.env.STRIPE_SECRET_KEY = 'sk_test_fake_key_for_unit_tests';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_fake_for_unit_tests';

const paymentService = await import('../paymentService.js');

describe('paymentService', () => {
  it('initializes Stripe client when STRIPE_SECRET_KEY is set', () => {
    expect(paymentService.stripe).toBeDefined();
    expect(paymentService.stripe).not.toBeNull();
  });

  it('exposes createPaymentIntent function', () => {
    expect(typeof paymentService.createPaymentIntent).toBe('function');
  });

  it('exposes retrievePaymentIntent function', () => {
    expect(typeof paymentService.retrievePaymentIntent).toBe('function');
  });

  it('exposes verifyWebhook function', () => {
    expect(typeof paymentService.verifyWebhook).toBe('function');
  });

  describe('verifyWebhook', () => {
    it('throws Stripe-Error when body + signature + secret do not match', () => {
      // Invalid signature + fake secret → constructEvent must fail
      expect(() => paymentService.verifyWebhook('{"foo":"bar"}', 'invalid-sig'))
        .toThrow();
    });
  });
});
