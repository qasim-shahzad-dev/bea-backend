import { z } from 'zod';

export const trackSignupSchema = z.object({
  body: z.object({
    referralCode: z.string().trim().min(4),
  }),
  query: z.any(),
  params: z.any(),
});
