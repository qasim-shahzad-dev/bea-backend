import { z } from 'zod';
import { COMPETITION_STATUS } from '../constants/index.js';

export const createCompetitionSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1, 'Competition title is required'),
    description: z.string().trim().optional(),
    startDate: z.coerce.date({ required_error: 'Start date is required' }),
    endDate: z.coerce.date({ required_error: 'End date is required' }),
    gracePeriodEndDate: z.coerce.date().optional(),
    status: z.enum(Object.values(COMPETITION_STATUS)).optional(),
  }).refine(
    (data) => data.endDate > data.startDate,
    { message: 'End date must be after start date', path: ['endDate'] }
  ),
  query: z.any(),
  params: z.any(),
});

export const updateCompetitionSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1).optional(),
    description: z.string().trim().optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    gracePeriodEndDate: z.coerce.date().optional(),
    status: z.enum(Object.values(COMPETITION_STATUS)).optional(),
    isExtended: z.boolean().optional(),
  }),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid competition ID format'),
  }),
});

export const listCompetitionsSchema = z.object({
  body: z.any(),
  query: z.object({
    status: z.enum(Object.values(COMPETITION_STATUS)).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  params: z.any(),
});

export const competitionIdSchema = z.object({
  body: z.any(),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid competition ID format'),
  }),
});

export const extendCompetitionSchema = z.object({
  body: z.object({
    newEndDate: z.coerce.date({ required_error: 'New end date is required' }),
    gracePeriodEndDate: z.coerce.date().optional(),
  }),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid competition ID format'),
  }),
});
