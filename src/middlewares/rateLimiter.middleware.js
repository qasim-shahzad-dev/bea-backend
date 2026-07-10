import rateLimit from 'express-rate-limit';
import { MESSAGES } from '../constants/index.js';

const limiterOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: MESSAGES.TOO_MANY_REQUESTS },
};

export const authLimiter = rateLimit({
  ...limiterOptions,
  windowMs: 15 * 60 * 1000,
  max: 20,
});

export const inviteLimiter = rateLimit({
  ...limiterOptions,
  windowMs: 60 * 60 * 1000,
  max: 100,
});
