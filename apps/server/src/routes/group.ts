import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { sendError } from '../lib/error.js';
import { userGroupService } from '../modules/user/userGroupService.js';
import { UserNotFoundError, GroupNotFoundError, GroupMembershipError } from '../modules/user/errors.js';
import { GROUP_TYPES, BUSINESS_SUBCATEGORIES, ROLES_IN_GROUP } from '../db/schema.js';

const router: Router = Router();

const createGroupSchema = z.object({
  type: z.enum(GROUP_TYPES),
  name: z.string().min(2).max(255),
  slug: z.string().max(255).optional(),
  description: z.string().max(2000).optional(),
  address: z.string().max(500).optional(),
  city: z.string().max(128).optional(),
  postalCode: z.string().max(16).optional(),
  country: z.string().length(2).default('DE'),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  subcategory: z.enum(BUSINESS_SUBCATEGORIES).optional(),
  taxId: z.string().max(32).optional(),
  businessRegistration: z.string().max(64).optional(),
});

const addMemberSchema = z.object({
  userId: z.number().int().positive(),
  roleInGroup: z.enum(ROLES_IN_GROUP).default('STAFF'),
  isPrimary: z.boolean().optional(),
});

const listGroupsSchema = z.object({
  type: z.enum(GROUP_TYPES).optional(),
  subcategory: z.enum(BUSINESS_SUBCATEGORIES).optional(),
  verifiedOnly: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

function handleGroupError(err: unknown, res: Response): boolean {
  if (err instanceof GroupNotFoundError) {
    sendError(res, 404, err.message, 'NOT_FOUND');
    return true;
  }
  if (err instanceof UserNotFoundError) {
    sendError(res, 404, err.message, 'NOT_FOUND');
    return true;
  }
  if (err instanceof GroupMembershipError) {
    sendError(res, err.statusCode, err.message, 'NOT_FOUND');
    return true;
  }
  return false;
}

// ─── GET /groups — Liste öffentlicher Groups (Marketplace) ─────────

router.get('/', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = listGroupsSchema.parse(req.query);
    const groups = await userGroupService.listPublicGroups(filters);
    res.json({ groups });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Invalid query', 'VALIDATION', err.flatten());
      return;
    }
    if (handleGroupError(err, res)) return;
    next(err);
  }
});

// ─── GET /groups/me — Eigene Groups (MUSS vor /:id sein!) ──────────

router.get('/me', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const userId = Number(user.sub);
    const groups = await userGroupService.getUserGroups(userId);
    res.json({ groups });
  } catch (err) {
    if (handleGroupError(err, res)) return;
    next(err);
  }
});

// ─── GET /groups/:id — Group-Details ─────────────────────────────

router.get('/:id', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    const group = await userGroupService.getGroupById(id);
    res.json({ group });
  } catch (err) {
    if (handleGroupError(err, res)) return;
    next(err);
  }
});

// ─── GET /groups/:id/members — Members einer Group ───────────────

router.get('/:id/members', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    // IDOR-Check: nur Members der Group dürfen Member-Liste sehen
    const user = (req as AuthenticatedRequest).user;
    const userId = Number(user.sub);
    const userGroups = await userGroupService.getUserGroups(userId);
    const isMember = userGroups.some((ug) => ug.groupId === id);
    if (!isMember && user.role !== 'ADMIN') {
      sendError(res, 403, 'Not a member of this group', 'FORBIDDEN');
      return;
    }

    const members = await userGroupService.getGroupMembers(id);
    res.json({ members });
  } catch (err) {
    if (handleGroupError(err, res)) return;
    next(err);
  }
});

// ─── POST /groups — Neue Group erstellen (auth required) ──────────

router.post('/', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = createGroupSchema.parse(req.body);
    const user = (req as AuthenticatedRequest).user;
    const userId = Number(user.sub);

    const group = await userGroupService.createGroup({
      ...data,
      ownerUserId: userId,
    });
    res.status(201).json({ group });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    if (handleGroupError(err, res)) return;
    next(err);
  }
});

// ─── POST /groups/:id/members — Member hinzufügen ───────────────

router.post('/:id/members', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    const data = addMemberSchema.parse(req.body);

    // IDOR-Check: nur OWNER/STAFF der Group dürfen Members adden
    const user = (req as AuthenticatedRequest).user;
    const userId = Number(user.sub);
    const userGroups = await userGroupService.getUserGroups(userId);
    const myMembership = userGroups.find((ug) => ug.groupId === id);
    if (!myMembership || (myMembership.roleInGroup !== 'OWNER' && myMembership.roleInGroup !== 'STAFF' && user.role !== 'ADMIN')) {
      sendError(res, 403, 'Only OWNER/STAFF can add members', 'FORBIDDEN');
      return;
    }

    const membership = await userGroupService.addMember({
      groupId: id,
      userId: data.userId,
      roleInGroup: data.roleInGroup,
      isPrimary: data.isPrimary,
      invitedBy: userId,
    });
    res.status(201).json({ membership });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    if (handleGroupError(err, res)) return;
    next(err);
  }
});

export default router;
