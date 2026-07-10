import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as promptService from '../services/prompt.service.js';
import * as responseService from '../services/response.service.js';

// --- ADMIN APIs ---

export const create = asyncHandler(async (req, res) => {
  const data = await promptService.createPrompt(req.validated.body, req.user.id);
  sendSuccess(res, { statusCode: 201, data });
});

export const update = asyncHandler(async (req, res) => {
  const data = await promptService.updatePrompt(req.validated.params.id, req.validated.body);
  sendSuccess(res, { data });
});

export const listAdmin = asyncHandler(async (req, res) => {
  const data = await promptService.listPromptsAdmin(req.validated.query);
  sendSuccess(res, { data });
});

export const calculateWinners = asyncHandler(async (req, res) => {
  const result = await promptService.calculateAndAwardPromptWinners(req.params.id);
  sendSuccess(res, { data: result });
});

export const listResponsesAdmin = asyncHandler(async (req, res) => {
  const data = await responseService.listResponsesAdmin({
    promptId: req.validated.params.id,
    schoolId: req.validated.query.schoolId,
    marketId: req.validated.query.marketId,
    page: req.validated.query.page,
    limit: req.validated.query.limit,
  });
  sendSuccess(res, { data });
});

// --- USER APIs ---

export const getToday = asyncHandler(async (req, res) => {
  const data = await promptService.getTodayPrompt();
  sendSuccess(res, { data });
});

export const listArchive = asyncHandler(async (req, res) => {
  const data = await promptService.listPromptsArchive(req.validated.query);
  sendSuccess(res, { data });
});
