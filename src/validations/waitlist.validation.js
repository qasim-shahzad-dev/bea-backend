import { z } from 'zod';

export const joinWaitlistSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
    fullName: z.string().trim().min(2).max(100).optional(),
    age: z.coerce.number().int().min(16).max(100).optional(),
    referralCode: z.string().trim().toLowerCase().optional(),
    schoolId: z.string().uuid().optional(),
    marketId: z.string().uuid().optional(),
  }),
  query: z.any(),
  params: z.any(),
});
