import { z } from 'zod';

export const submitResponseSchema = z.object({
  body: z.object({
    responseText: z.string().trim().min(1, 'Response text is required').max(2000, 'Response is too long'),
  }),
  query: z.any(),
  params: z.object({
    promptId: z.string().uuid('Invalid prompt ID format'),
  }),
});

export const listResponsesSchema = z.object({
  body: z.any(),
  query: z.object({
    scope: z.enum(['campus', 'market', 'national']).default('national'),
    search: z.string().optional(),
    sortBy: z.enum(['liked', 'recent']).default('liked'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  params: z.object({
    promptId: z.string().uuid('Invalid prompt ID format'),
  }),
});

export const responseIdSchema = z.object({
  body: z.any(),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid response ID format'),
  }),
});

export const submitCommentSchema = z.object({
  body: z.object({
    commentText: z.string().trim().min(1, 'Comment text is required').max(1000, 'Comment is too long'),
  }),
  query: z.any(),
  params: z.object({
    id: z.string().uuid('Invalid response ID format'),
  }),
});

export const listCommentsSchema = z.object({
  body: z.any(),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  params: z.object({
    id: z.string().uuid('Invalid response ID format'),
  }),
});
