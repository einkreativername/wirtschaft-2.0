import { describe, expect, it } from 'vitest';
import { PaymentsUnavailableError } from '../paymentService.js';

describe('PaymentsUnavailableError', () => {
  it('is a 503 the checkout route can show as disabled', () => {
    const err = new PaymentsUnavailableError();
    expect(err.statusCode).toBe(503);
    expect(err.code).toBe('PAYMENTS_UNAVAILABLE');
    expect(err.message).toBe('Payments are not configured');
  });
});
