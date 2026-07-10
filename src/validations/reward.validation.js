import { z } from 'zod';

export const createRewardSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required'),
    description: z.string().optional(),
    rewardType: z.string().min(1, 'Reward type is required'),
    unlockType: z.string().min(1, 'Unlock type is required'),
    requiredPoints: z.number().int().min(0).optional(),
    requiredInvites: z.number().int().min(0).optional(),
    requiredRank: z.number().int().min(1).optional(),
    quantity: z.number().int().min(0).optional(),
  }),
});

export const updateRewardSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid reward ID'),
  }),
  body: z.object({
    title: z.string().min(1).optional(),
    description: z.string().optional(),
    rewardType: z.string().min(1).optional(),
    unlockType: z.string().min(1).optional(),
    requiredPoints: z.number().int().min(0).optional().nullable(),
    requiredInvites: z.number().int().min(0).optional().nullable(),
    requiredRank: z.number().int().min(1).optional().nullable(),
    quantity: z.number().int().min(0).optional().nullable(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  }),
});

export const rewardIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid reward ID'),
  }),
});

export const updateRedemptionStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid redemption ID'),
  }),
  body: z.object({
    status: z.enum(['APPROVED', 'REJECTED', 'REDEEMED']),
  }),
});
