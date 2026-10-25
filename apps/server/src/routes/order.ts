import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { createOrder, applyOrderEvent, getOrderById, listOrdersForUser, listOrdersForGroup, getOrderStatusHistory, OrderNotFoundError, OrderForbiddenError, OrderBadRequestError } from '../modules/orders/orderService.js';
import { ORDER_EVENTS, type OrderEvent, type OrderStatus } from '../modules/orders/orderStateMachine.js';
import { DomainError, sendError } from '../lib/error.js';

import { Router as RouterType } from "express";
export const orderRouter: RouterType = Router();
// Auth per-route (siehe cart.ts für Begründung)
const requireAuthMw = requireAuth();

const createOrderBody = z.object({
  billingAddress: z.object({
    name: z.string().min(1).max(255),
    street: z.string().min(1).max(255),
    city: z.string().min(1).max(128),
    zip: z.string().min(1).max(16),
    country: z.string().min(2).max(2).default('DE'),
  }),
  notes: z.string().max(500).optional(),
});

const updateStatusBody = z.object({
  event: z.enum(ORDER_EVENTS as [OrderEvent, ...OrderEvent[]]),
});

orderRouter.post('/orders/checkout', requireAuthMw, async (req, res) => {
  try {
    const input = createOrderBody.parse(req.body);
    const result = await createOrder(Number((req as AuthenticatedRequest).user.sub), input);
    res.status(201).json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Invalid input', 'VALIDATION', err.issues);
    } else if (err instanceof OrderBadRequestError) {
      sendError(res, 400, err.message, 'BAD_REQUEST');
    } else if (err instanceof DomainError) {
      sendError(res, err.statusCode, err.message, err.code);
    } else {
      sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
    }
  }
});

orderRouter.get('/orders', requireAuthMw, async (req, res) => {
  try {
    const status = req.query.status as OrderStatus | undefined;
    const orders = await listOrdersForUser(Number((req as AuthenticatedRequest).user.sub), status);
    res.json({ orders });
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

orderRouter.get('/orders/:id', requireAuthMw, async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const order = await getOrderById(Number((req as AuthenticatedRequest).user.sub), orderId);
    if (!order) {
      sendError(res, 404, 'Order not found', 'NOT_FOUND');
      return;
    }
    // Welle 7 Plan 04: Status-History inkludieren
    const statusHistory = await getOrderStatusHistory(orderId);
    res.json({ ...order, statusHistory });
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

orderRouter.patch('/orders/:id/status', requireAuthMw, async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const { event } = updateStatusBody.parse(req.body);
    const updated = await applyOrderEvent(Number((req as AuthenticatedRequest).user.sub), orderId, event);
    res.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Invalid input', 'VALIDATION', err.issues);
    } else if (err instanceof OrderNotFoundError) {
      sendError(res, 404, err.message, 'NOT_FOUND');
    } else if (err instanceof OrderForbiddenError) {
      sendError(res, 403, err.message, 'FORBIDDEN');
    } else {
      sendError(res, 400, (err as Error).message, 'BAD_REQUEST');
    }
  }
});

orderRouter.get('/groups/:groupId/orders', requireAuthMw, async (req, res) => {
  try {
    const groupId = Number(req.params.groupId);
    const status = req.query.status as OrderStatus | undefined;
    const orders = await listOrdersForGroup(Number((req as AuthenticatedRequest).user.sub), groupId, status);
    res.json({ orders });
  } catch (err) {
    if (err instanceof OrderForbiddenError) {
      sendError(res, 403, err.message, 'FORBIDDEN');
    } else {
      sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
    }
  }
});
