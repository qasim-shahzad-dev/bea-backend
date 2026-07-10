import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as waitlistService from '../services/waitlist.service.js';
import * as authService from '../services/auth.service.js';
import { getClientIp, getUserAgent } from '../utils/request.util.js';
import { MESSAGES } from '../constants/index.js';

export const join = asyncHandler(async (req, res) => {
  const { user, magicLink } = await waitlistService.joinWaitlist({
    ...req.validated.body,
    ipAddress: getClientIp(req),
    userAgent: getUserAgent(req),
  });

  sendSuccess(res, {
    statusCode: 201,
    message: MESSAGES.WAITLIST_JOINED,
    data: { user: authService.toPublicUser(user), magicLink },
  });
});

export const status = asyncHandler(async (req, res) => {
  const data = await waitlistService.getWaitlistStatus(req.user);
  sendSuccess(res, { data });
});

export const dashboard = asyncHandler(async (req, res) => {
  const data = await waitlistService.getDashboard(req.user);
  sendSuccess(res, { data });
});
