import * as rewardService from '../services/reward.service.js';
import { sendSuccess } from '../utils/response.js';
import asyncHandler from '../utils/asyncHandler.js';

// User endpoints
export const listRewards = asyncHandler(async (req, res) => {
  const rewards = await rewardService.listAvailableRewards(req.user);
  sendSuccess(res, { data: rewards });
});

export const redeemReward = asyncHandler(async (req, res) => {
  const redemption = await rewardService.requestRedemption(req.user.id, req.params.id);
  sendSuccess(res, { statusCode: 201, data: redemption });
});

export const myProgress = asyncHandler(async (req, res) => {
  const progress = await rewardService.getMyProgress(req.user.id);
  sendSuccess(res, { data: progress });
});

// Admin endpoints
export const create = asyncHandler(async (req, res) => {
  const reward = await rewardService.createReward(req.body);
  sendSuccess(res, { statusCode: 201, data: reward });
});

export const listAdmin = asyncHandler(async (req, res) => {
  const rewards = await rewardService.listRewards();
  sendSuccess(res, { data: rewards });
});

export const update = asyncHandler(async (req, res) => {
  const reward = await rewardService.updateReward(req.params.id, req.body);
  sendSuccess(res, { data: reward });
});

export const listRedemptions = asyncHandler(async (req, res) => {
  const redemptions = await rewardService.listRedemptions(req.query.status);
  sendSuccess(res, { data: redemptions });
});

export const updateRedemptionStatus = asyncHandler(async (req, res) => {
  const redemption = await rewardService.updateRedemptionStatus(req.params.id, req.body.status);
  sendSuccess(res, { data: redemption });
});
