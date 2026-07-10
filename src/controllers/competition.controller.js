import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as competitionService from '../services/competition.service.js';

export const create = asyncHandler(async (req, res) => {
  const data = await competitionService.createCompetition(
    req.validated.body,
    req.user.id
  );
  sendSuccess(res, { statusCode: 201, data });
});

export const getById = asyncHandler(async (req, res) => {
  const data = await competitionService.getCompetitionById(req.validated.params.id);
  sendSuccess(res, { data });
});

export const update = asyncHandler(async (req, res) => {
  const data = await competitionService.updateCompetition(
    req.validated.params.id,
    req.validated.body
  );
  sendSuccess(res, { data });
});

export const deleteById = asyncHandler(async (req, res) => {
  const data = await competitionService.deleteCompetition(req.validated.params.id);
  sendSuccess(res, { data });
});

export const extend = asyncHandler(async (req, res) => {
  const data = await competitionService.extendCompetition(
    req.validated.params.id,
    req.validated.body
  );
  sendSuccess(res, { data });
});

export const list = asyncHandler(async (req, res) => {
  const data = await competitionService.listCompetitions(req.validated.query);
  sendSuccess(res, { data });
});

export const listAll = asyncHandler(async (req, res) => {
  const data = await competitionService.listAllCompetitions(req.query);
  sendSuccess(res, { data });
});
