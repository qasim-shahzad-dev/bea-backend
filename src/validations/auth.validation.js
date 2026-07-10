import { z } from 'zod';

const email = z.string().trim().toLowerCase().email();

export const requestMagicLinkSchema = z.object({
  body: z.object({ email }),
  query: z.any(),
  params: z.any(),
});

export const verifyMagicLinkSchema = z.object({
  body: z.any(),
  query: z.object({ token: z.string().min(32) }),
  params: z.any(),
});

export const adminLoginSchema = z.object({
  body: z.object({
    email,
    password: z.string().min(8),
  }),
  query: z.any(),
  params: z.any(),
});
