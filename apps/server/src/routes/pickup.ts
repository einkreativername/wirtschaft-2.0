import { Router, type Response } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { createPickupSlot, listUpcomingSlots } from '../modules/pickup/pickupService.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../lib/error.js';
import { sendError } from '../lib/error.js';

import { Router as RouterType } from "express";
export const pickupRouter: RouterType = Router();
const requireAuthMw = requireAuth();

const pickupSlotBody = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  capacity: z.number().int().positive().default(10),
});

pickupRouter.post('/pickup-locations/:id/slots', requireAuthMw, async (req, res) => {
  try {
    const locationId = Number(req.params.id);
    const input = pickupSlotBody.parse(req.body);
    const slot = await createPickupSlot(Number((req as AuthenticatedRequest).user.sub), locationId, input);
    res.status(201).json(slot);
  } catch (err) { handleError(err, res); }
});

pickupRouter.get('/pickup-locations/:id/slots', requireAuthMw, async (req, res) => {
  try {
    const locationId = Number(req.params.id);
    const slots = await listUpcomingSlots(locationId);
    res.json({ slots });
  } catch (err) { sendError(res, 500, 'Internal error', 'INTERNAL_ERROR'); }
});

function handleError(err: unknown, res: Response) {
  if (err instanceof z.ZodError) {
    sendError(res, 400, 'Invalid input', 'VALIDATION', err.issues);
  } else if (err instanceof NotFoundError) {
    sendError(res, 404, err.message, 'NOT_FOUND');
  } else if (err instanceof ForbiddenError) {
    sendError(res, 403, err.message, 'FORBIDDEN');
  } else if (err instanceof BadRequestError) {
    sendError(res, 400, err.message, 'BAD_REQUEST');
  } else {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
}
