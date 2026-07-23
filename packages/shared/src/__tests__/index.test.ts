import { describe, it, expect } from 'vitest';
import {
  APP_NAME,
  APP_VERSION,
  USER_ROLES,
  ORDER_STATUS,
  PAYMENT_STATUS,
  type UserRole,
  type OrderStatus,
  type PaymentStatus,
} from '../index.js';

describe('wirtschaft-shared smoke-test', () => {
  it('exports APP_NAME', () => {
    expect(APP_NAME).toBe('wirtschaft-shared');
  });

  it('exports APP_VERSION', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('exports USER_ROLES enum', () => {
    expect(USER_ROLES).toEqual(['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN']);
  });

  it('exports ORDER_STATUS enum', () => {
    expect(ORDER_STATUS).toEqual([
      'PENDING',
      'CONFIRMED',
      'PREPARING',
      'READY',
      'COMPLETED',
      'CANCELED',
      'EXPIRED',
    ]);
  });

  it('exports PAYMENT_STATUS enum', () => {
    expect(PAYMENT_STATUS).toEqual(['PENDING', 'PAID', 'FAILED', 'REFUNDED']);
  });

  it('UserRole type is a union of USER_ROLES values', () => {
    const role: UserRole = 'CONSUMER';
    expect(USER_ROLES).toContain(role);
  });

  it('OrderStatus type is a union of ORDER_STATUS values', () => {
    const status: OrderStatus = 'PENDING';
    expect(ORDER_STATUS).toContain(status);
  });

  it('PaymentStatus type is a union of PAYMENT_STATUS values', () => {
    const status: PaymentStatus = 'PAID';
    expect(PAYMENT_STATUS).toContain(status);
  });
});
