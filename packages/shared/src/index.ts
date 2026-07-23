// @wirtschaft/shared — Domain-Enums, Constants, Type-Aliase
// Welle 0 / Plan 01

export const APP_NAME = 'wirtschaft-shared';
export const APP_VERSION = '0.1.0';

// User-Rollen
export const USER_ROLES = ['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// Order-Lifecycle
export const ORDER_STATUS = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'COMPLETED',
  'CANCELED',
  'EXPIRED',
] as const;
export type OrderStatus = (typeof ORDER_STATUS)[number];

// Payment-Lifecycle
export const PAYMENT_STATUS = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUS)[number];
