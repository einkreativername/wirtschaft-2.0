/**
 * Push-Service Stub (Welle 4 Plan 05 — TODO)
 *
 * Vollständige Implementation kommt in Welle 4 Plan 05 mit VAPID-Keys.
 * Aktuell: No-Op-Funktionen, damit groupService/cartService kompiliert.
 */
import { logger } from '../../lib/logger.js';

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: {
    url?: string;
    orderId?: string;
    messageId?: string;
    type?: string;
  };
}

export interface SendResult {
  success: number;
  failed: number;
  errors: Array<{ subscriptionId: string; statusCode: number; message: string }>;
}

export async function sendPushToUser(_userId: number, _payload: PushPayload): Promise<SendResult> {
  // TODO Welle 4 Plan 05: echte VAPID-Implementation
  logger.debug('pushService.sendPushToUser is a no-op (will be implemented in Welle 4 Plan 05)');
  return { success: 0, failed: 0, errors: [] };
}

export async function sendPushToUsers(_userIds: number[], _payload: PushPayload): Promise<SendResult> {
  return { success: 0, failed: 0, errors: [] };
}
