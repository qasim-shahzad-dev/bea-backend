import { z } from 'zod';
import { ENTITY_STATUS } from '../constants/index.js';

export const createSchoolSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'School name is required'),
    city: z.string().trim().optional(),
    state: z.string().trim().optional(),
    marketId: z.string().uuid('Invalid market ID format').optional(),
    imageUrl: z.string().url('Invalid image URL format').optional().or(z.string().length(0)),
  }),
  query: z.any(),
  params: z.any(),
});

export const updateSchoolSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).optional(),
    city: z.string().trim().optional(),
    state: z.string().trim().optional(),
    marketId: z.string().uuid('Invalid market ID format').optional(),
    imageUrl: z.string().url('Invalid image URL format').optional().or(z.string().length(0)),
    status: z.enum(Object.values(ENTITY_STATUS)).optional(),
  }),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid school ID format'),
  }),
});

export const listSchoolsSchema = z.object({
  body: z.any(),
  query: z.object({
    status: z.enum(Object.values(ENTITY_STATUS)).default(ENTITY_STATUS.ACTIVE),
    marketId: z.string().uuid('Invalid market ID format').optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().optional(),
  }),
  params: z.any(),
});

export const schoolIdSchema = z.object({
  body: z.any(),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid school ID format'),
  }),
});
