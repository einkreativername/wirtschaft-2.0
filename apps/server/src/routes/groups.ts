import { Router, type Response } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { updateGroup, listMembers, inviteMemberByEmail, changeMemberRole, removeMember } from '../modules/groups/groupService.js'; // eslint-disable-line @typescript-eslint/no-unused-vars
import { createPickupLocation, listPickupLocationsForGroup } from '../modules/pickup/pickupService.js';
import { getGroupStats } from '../modules/groups/groupStatsService.js';
import { activityService } from '../modules/activity/activityService.js';
import { db } from '../db/client.js';
import { products } from '../db/schema.js';
import { eq, and, isNull } from 'drizzle-orm';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { NotFoundError, ForbiddenError, BadRequestError, ConflictError } from '../lib/error.js';
import { sendError } from '../lib/error.js';

import { Router as RouterType } from "express";
export const groupRouter: RouterType = Router();
const requireAuthMw = requireAuth();

const updateGroupBody = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  subcategory: z.enum(['LANDWIRTSCHAFT', 'HANDWERK', 'HAUSVERWALTUNG', 'DIENSTLEISTUNG', 'GASTRO', 'GESUNDHEIT', 'BILDUNG', 'SONSTIGE']).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  addressStreet: z.string().max(255).optional(),
  addressCity: z.string().max(128).optional(),
  addressZip: z.string().max(16).optional(),
  avatarUrl: z.string().url().optional(),
});

const inviteBody = z.object({ email: z.string().email() });

const changeRoleBody = z.object({
  userId: z.number().int().positive(),
  role: z.enum(['OWNER', 'STAFF', 'MEMBER', 'VIEWER']),
});

const removeMemberBody = z.object({ userId: z.number().int().positive() });

const pickupLocationBody = z.object({
  name: z.string().min(1).max(128),
  addressStreet: z.string().min(1).max(255),
  addressCity: z.string().min(1).max(128),
  addressZip: z.string().min(1).max(16),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});



groupRouter.get('/:id/members', requireAuthMw, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const members = await listMembers(Number((req as AuthenticatedRequest).user.sub), groupId);
    res.json({ members });
  } catch (err) { sendError(res, 500, 'Internal error', 'INTERNAL_ERROR'); }
});

groupRouter.patch('/:id', requireAuthMw, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const input = updateGroupBody.parse(req.body);
    const group = await updateGroup(Number((req as AuthenticatedRequest).user.sub), groupId, input);
    res.json(group);
  } catch (err) {
    handleError(err, res);
  }
});

groupRouter.post('/:id/invite', requireAuthMw, async (req, res) => {
  try {
    const groupId = req.params.id;
    const { email } = inviteBody.parse(req.body);
    const member = await inviteMemberByEmail(Number((req as AuthenticatedRequest).user.sub), groupId, email);
    res.status(201).json(member);
  } catch (err) { handleError(err, res); }
});

groupRouter.patch('/:id/members/role', requireAuthMw, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const { userId, role } = changeRoleBody.parse(req.body);
    const updated = await changeMemberRole(Number((req as AuthenticatedRequest).user.sub), groupId, userId, role);
    res.json(updated);
  } catch (err) { handleError(err, res); }
});

groupRouter.delete('/:id/members', requireAuthMw, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const { userId } = removeMemberBody.parse(req.body);
    await removeMember(Number((req as AuthenticatedRequest).user.sub), groupId, userId);
    res.status(204).end();
  } catch (err) { handleError(err, res); }
});

groupRouter.get('/:id/stats', requireAuthMw, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const stats = await getGroupStats(Number((req as AuthenticatedRequest).user.sub), groupId);
    res.json(stats);
  } catch (err) { handleError(err, res); }
});

// Pickup-Locations
groupRouter.get('/:id/pickup-locations', requireAuthMw, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const locations = await listPickupLocationsForGroup(groupId);
    res.json({ locations });
  } catch (err) { sendError(res, 500, 'Internal error', 'INTERNAL_ERROR'); }
});

// Group-Products (List alle Produkte einer Group, für Group-Management-UI)
groupRouter.get('/:id/products', requireAuthMw, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const list = await db.select()
      .from(products)
      .where(and(eq(products.groupId, groupId), isNull(products.deletedAt)))
      .orderBy(products.name);
    res.json({ products: list });
  } catch (err) { sendError(res, 500, 'Internal error', 'INTERNAL_ERROR'); }
});

groupRouter.post('/:id/pickup-locations', requireAuthMw, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const input = pickupLocationBody.parse(req.body);
    const loc = await createPickupLocation(Number((req as AuthenticatedRequest).user.sub), groupId, input);
    res.status(201).json(loc);
  } catch (err) { handleError(err, res); }
});

// Welle 11 #11-9: Activity-Feed einer Group
groupRouter.get('/:id/activity', async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    if (!Number.isInteger(groupId) || groupId <= 0) {
      return sendError(res, 400, 'Invalid group id', 'BAD_REQUEST');
    }
    const query = z
      .object({
        limit: z.coerce.number().int().min(1).max(50).optional(),
        beforeId: z.coerce.number().int().positive().optional(),
        type: z.enum(['product_created', 'product_updated', 'review_received', 'order_received', 'milestone_orders_100', 'milestone_reviews_50']).optional(),
        since: z.coerce.date().optional(),
      })
      .parse(req.query);
    const items = await activityService.listForGroup(groupId, query);
    res.json({ items, nextBeforeId: items.length > 0 ? items[items.length - 1]!.id : null });
  } catch (err) { handleError(err, res); }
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
  } else if (err instanceof ConflictError) {
    sendError(res, 409, err.message, 'CONFLICT');
  } else {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
}
