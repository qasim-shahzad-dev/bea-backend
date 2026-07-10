import * as pointRuleService from '../services/pointRule.service.js';
import * as pointsService from '../services/points.service.js';
import { sendSuccess } from '../utils/response.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listPointRules = asyncHandler(async (req, res) => {
  const rules = await pointRuleService.listPointRules();
  sendSuccess(res, { data: rules });
});

export const updatePointRule = asyncHandler(async (req, res) => {
  const { action } = req.params;
  const { points } = req.body;
  const rule = await pointRuleService.updatePointRule(action, points);
  sendSuccess(res, { data: rule });
});

export const listPointsLedger = asyncHandler(async (req, res) => {
  const data = await pointsService.listPointsLedger(req.validated.query);
  sendSuccess(res, { data });
});

export const adjustPoints = asyncHandler(async (req, res) => {
  const data = await pointsService.adjustPoints({
    ...req.validated.body,
    adminId: req.user.id,
  });
  sendSuccess(res, { statusCode: 201, data });
});
