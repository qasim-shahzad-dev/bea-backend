import { z } from 'zod';
import { INVITE_STATUS } from '../constants/index.js';

export const inviteAmbassadorSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
  }),
  query: z.any(),
  params: z.any(),
});

export const listInvitesSchema = z.object({
  body: z.any(),
  query: z.object({
    status: z.enum(Object.values(INVITE_STATUS)).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  params: z.any(),
});

export const inviteIdSchema = z.object({
  body: z.any(),
  query: z.any(),
  params: z.object({ id: z.string().uuid() }),
});

export const listPointsLedgerSchema = z.object({
  body: z.any(),
  query: z.object({
    userId: z.string().uuid().optional(),
    competitionId: z.string().uuid().optional(),
    pointCategory: z.string().optional(),
    scope: z.string().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  params: z.any(),
});

export const adjustPointsSchema = z.object({
  body: z.object({
    userId: z.string().uuid('Invalid user ID format'),
    points: z.number().int().refine((val) => val !== 0, {
      message: 'Points adjustment cannot be 0',
    }),
    pointCategory: z.string().optional().default('admin_adjustment'),
    scope: z.enum(['campus', 'market', 'national']).optional().default('national'),
    competitionId: z.string().uuid().optional(),
  }),
  query: z.any(),
  params: z.any(),
});
