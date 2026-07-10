import * as analyticsService from '../services/analytics.service.js';
import { sendSuccess } from '../utils/response.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getDashboardAnalytics();
  sendSuccess(res, { data });
});
