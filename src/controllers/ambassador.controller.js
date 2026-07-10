import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as ambassadorService from '../services/ambassador.service.js';
import * as authService from '../services/auth.service.js';
import { MESSAGES } from '../constants/index.js';

export const validateInvite = asyncHandler(async (req, res) => {
  const invite = await ambassadorService.findValidInvite(req.validated.query.token);
  sendSuccess(res, {
    data: { email: invite.email, expiresAt: invite.expiresAt },
  });
});

export const completeOnboarding = asyncHandler(async (req, res) => {
  const { user, token, referralLink } = await ambassadorService.completeOnboarding(
    req.validated.body
  );

  sendSuccess(res, {
    statusCode: 201,
    message: MESSAGES.ONBOARDING_COMPLETE,
    data: { token, referralLink, user: authService.toPublicUser(user) },
  });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await ambassadorService.getAmbassadorDashboardData(req.user);
  sendSuccess(res, { data });
});

export const getCalendar = asyncHandler(async (req, res) => {
  const data = await ambassadorService.getCalendarEvents(req.user);
  sendSuccess(res, { data });
});

export const getReferrals = asyncHandler(async (req, res) => {
  const network = await ambassadorService.getReferralNetwork(req.user.id);
  sendSuccess(res, { data: network });
});

export const getLeaderboard = asyncHandler(async (req, res) => {
  const leaderboard = await ambassadorService.getAmbassadorLeaderboard();
  sendSuccess(res, { data: leaderboard });
});
