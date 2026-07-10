import { z } from 'zod';

export const validateInviteSchema = z.object({
  body: z.any(),
  query: z.object({ token: z.string().min(32) }),
  params: z.any(),
});

export const completeOnboardingSchema = z.object({
  body: z.object({
    token: z.string().min(32),
    fullName: z.string().trim().min(2).max(100),
    schoolId: z.string().uuid(),
    marketId: z.string().uuid(),
  }),
  query: z.any(),
  params: z.any(),
});
