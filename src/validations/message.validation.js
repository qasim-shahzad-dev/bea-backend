import { z } from 'zod';

export const sendMessageSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1, 'Title is required'),
    body: z.string().trim().min(1, 'Body is required'),
    targetType: z.enum(['all', 'ambassadors', 'school', 'market'], {
      required_error: 'targetType is required',
    }),
    targetId: z.string().uuid().optional(),
    deliveryChannel: z.enum(['forum', 'email', 'both'], {
      required_error: 'deliveryChannel is required',
    }),
  }),
  query: z.any(),
  params: z.any(),
});

export const listMessagesSchema = z.object({
  body: z.any(),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  params: z.any(),
});
