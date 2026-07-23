/**
 * Order State-Machine (Welle 5 Plan 04)
 *
 * Allowed transitions:
 *   PENDING    → CONFIRMED, CANCELED
 *   CONFIRMED  → PREPARING, CANCELED, REFUNDED
 *   PREPARING  → READY, CANCELED
 *   READY      → COMPLETED
 *   COMPLETED  → REFUNDED
 *   CANCELED   → (terminal)
 *   REFUNDED   → (terminal)
 */

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELED'
  | 'REFUNDED';

export type OrderEvent =
  | 'CONFIRM'
  | 'START_PREPARING'
  | 'MARK_READY'
  | 'COMPLETE'
  | 'CANCEL'
  | 'REFUND';

const TRANSITIONS: Record<OrderStatus, Partial<Record<OrderEvent, OrderStatus>>> = {
  PENDING: { CONFIRM: 'CONFIRMED', CANCEL: 'CANCELED' },
  CONFIRMED: { START_PREPARING: 'PREPARING', CANCEL: 'CANCELED', REFUND: 'REFUNDED' },
  PREPARING: { MARK_READY: 'READY', CANCEL: 'CANCELED' },
  READY: { COMPLETE: 'COMPLETED' },
  COMPLETED: { REFUND: 'REFUNDED' },
  CANCELED: {},
  REFUNDED: {},
};

export function canTransition(from: OrderStatus, event: OrderEvent): boolean {
  return !!TRANSITIONS[from]?.[event];
}

export function applyTransition(from: OrderStatus, event: OrderEvent): OrderStatus {
  const to = TRANSITIONS[from]?.[event];
  if (!to) {
    throw new Error(`Invalid transition: ${from} + ${event}`);
  }
  return to;
}

export const ORDER_EVENTS: OrderEvent[] = ['CONFIRM', 'START_PREPARING', 'MARK_READY', 'COMPLETE', 'CANCEL', 'REFUND'];
