import { z } from 'zod';
import { ENTITY_STATUS } from '../constants/index.js';

export const createPromptSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1, 'Prompt title is required'),
    description: z.string().trim().optional(),
    promptDate: z.coerce.date({ required_error: 'Prompt date is required' }),
  }),
  query: z.any(),
  params: z.any(),
});

export const updatePromptSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1).optional(),
    description: z.string().trim().optional(),
    promptDate: z.coerce.date().optional(),
    status: z.enum(Object.values(ENTITY_STATUS)).optional(),
  }),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid prompt ID format'),
  }),
});

export const listPromptsAdminSchema = z.object({
  body: z.any(),
  query: z.object({
    competitionId: z.string().uuid().optional(),
    status: z.enum(Object.values(ENTITY_STATUS)).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  params: z.any(),
});

export const promptIdSchema = z.object({
  body: z.any(),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid prompt ID format'),
  }),
});

export const listPromptsUserSchema = z.object({
  body: z.any(),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  params: z.any(),
});

export const listResponsesAdminSchema = z.object({
  body: z.any(),
  query: z.object({
    schoolId: z.string().uuid().optional(),
    marketId: z.string().uuid().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  params: z.object({
    id: z.string().uuid('Invalid prompt ID format'),
  }),
});
