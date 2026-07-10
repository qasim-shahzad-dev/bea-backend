import { z } from 'zod';

export const createPostSchema = z.object({
  body: z.object({
    title: z.string().optional(),
    body: z.string().min(1, 'Body is required'),
    scope: z.enum(['CAMPUS', 'MARKET', 'NATIONAL']),
  }),
});

export const listPostsSchema = z.object({
  query: z.object({
    scope: z.enum(['CAMPUS', 'MARKET', 'NATIONAL']).optional(),
    page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
    limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 10)),
    sortBy: z.enum(['recent', 'popular']).optional(),
    search: z.string().optional(),
  }),
});

export const postIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid post ID'),
  }),
});

export const createCommentSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid post ID'),
  }),
  body: z.object({
    commentText: z.string().min(1, 'Comment text is required'),
  }),
});

export const commentIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid comment ID'),
  }),
});
