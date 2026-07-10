import * as leaderboardService from '../services/leaderboard.service.js';
import { sendSuccess } from '../utils/response.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * GET /leaderboards/me?scope=campus|market|national
 * Unified endpoint: returns user stats + leaderboard list for the selected scope.
 */
export const getMeLeaderboard = asyncHandler(async (req, res) => {
  const scope = req.query.scope || 'campus'; // default to campus tab
  const data = await leaderboardService.getMyLeaderboard(req.user.id, scope);
  sendSuccess(res, { data });
});

export const getNationalLeaderboard = asyncHandler(async (req, res) => {
  const data = await leaderboardService.getLeaderboard('national', null, req.user.id);
  sendSuccess(res, { data });
});

export const getMarketLeaderboard = asyncHandler(async (req, res) => {
  const data = await leaderboardService.getLeaderboard('market', req.params.id, req.user.id);
  sendSuccess(res, { data });
});

export const getSchoolLeaderboard = asyncHandler(async (req, res) => {
  const data = await leaderboardService.getLeaderboard('school', req.params.id, req.user.id);
  sendSuccess(res, { data });
});
