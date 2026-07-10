import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as referralService from '../services/referral.service.js';

export const getMyLink = asyncHandler(async (req, res) => {
  const referralCode = req.user.referralCode;
  const referralLink = referralService.buildReferralLink(referralCode);
  sendSuccess(res, { data: { referralLink, referralCode } });
});

export const getMyStats = asyncHandler(async (req, res) => {
  const stats = await referralService.getReferralStats(req.user.id);
  sendSuccess(res, { data: stats });
});

export const getTree = asyncHandler(async (req, res) => {
  const tree = await referralService.getReferralTree(req.user.id);
  sendSuccess(res, { data: tree });
});

export const trackSignup = asyncHandler(async (req, res) => {
  const result = await referralService.trackSignup(req.body.referralCode);
  sendSuccess(res, { data: result });
});
