import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { addItemToCart, updateCartItem, removeCartItem, clearCart, listCartItems, CartNotFoundError, CartForbiddenError, CartBadRequestError } from '../modules/cart/cartService.js';
import { sendError } from '../lib/error.js';

import { Router as RouterType } from "express";
export const cartRouter: RouterType = Router();
const requireAuthMw = requireAuth();

const addItemBody = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().positive(),
});

const updateItemBody = z.object({
  quantity: z.number().int().min(0),
});

cartRouter.get('/cart', requireAuthMw, async (req, res) => {
  try {
    const result = await listCartItems(Number((req as AuthenticatedRequest).user.sub));
    res.json(result);
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

cartRouter.post('/cart/items', requireAuthMw, async (req, res) => {
  try {
    const input = addItemBody.parse(req.body);
    const item = await addItemToCart(Number((req as AuthenticatedRequest).user.sub), input);
    res.status(201).json(item);
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Invalid input', 'VALIDATION', err.issues);
    } else if (err instanceof CartNotFoundError) {
      sendError(res, 404, err.message, 'NOT_FOUND');
    } else if (err instanceof CartBadRequestError) {
      sendError(res, 400, err.message, 'BAD_REQUEST');
    } else {
      sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
    }
  }
});

cartRouter.patch('/cart/items/:itemId', requireAuthMw, async (req, res) => {
  try {
    const itemId = Number(req.params.itemId);
    const { quantity } = updateItemBody.parse(req.body);
    const item = await updateCartItem(Number((req as AuthenticatedRequest).user.sub), itemId, quantity);
    res.json(item);
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Invalid input', 'VALIDATION', err.issues);
    } else if (err instanceof CartNotFoundError) {
      sendError(res, 404, err.message, 'NOT_FOUND');
    } else if (err instanceof CartForbiddenError) {
      sendError(res, 403, err.message, 'FORBIDDEN');
    } else if (err instanceof CartBadRequestError) {
      sendError(res, 400, err.message, 'BAD_REQUEST');
    } else {
      sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
    }
  }
});

cartRouter.delete('/cart/items/:itemId', requireAuthMw, async (req, res) => {
  try {
    const itemId = Number(req.params.itemId);
    await removeCartItem(Number((req as AuthenticatedRequest).user.sub), itemId);
    res.status(204).end();
  } catch (err) {
    if (err instanceof CartNotFoundError) {
      sendError(res, 404, err.message, 'NOT_FOUND');
    } else if (err instanceof CartForbiddenError) {
      sendError(res, 403, err.message, 'FORBIDDEN');
    } else {
      sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
    }
  }
});

cartRouter.delete('/cart', requireAuthMw, async (req, res) => {
  try {
    await clearCart(Number((req as AuthenticatedRequest).user.sub));
    res.status(204).end();
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});
