import { z } from 'zod';
import { ENTITY_STATUS } from '../constants/index.js';

export const createMarketSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Market name is required'),
    city: z.string().trim().optional(),
    state: z.string().trim().optional(),
    country: z.string().trim().optional(),
    unlockTarget: z.coerce.number().int().min(0).optional(),
  }),
  query: z.any(),
  params: z.any(),
});

export const updateMarketSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).optional(),
    city: z.string().trim().optional(),
    state: z.string().trim().optional(),
    country: z.string().trim().optional(),
    unlockTarget: z.coerce.number().int().min(0).optional(),
    status: z.enum(Object.values(ENTITY_STATUS)).optional(),
  }),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid market ID format'),
  }),
});

export const listMarketsSchema = z.object({
  body: z.any(),
  query: z.object({
    status: z.enum(Object.values(ENTITY_STATUS)).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().optional(),
  }),
  params: z.any(),
});

export const marketIdSchema = z.object({
  body: z.any(),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid market ID format'),
  }),
});
