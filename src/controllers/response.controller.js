import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as responseService from '../services/response.service.js';

export const submitResponse = asyncHandler(async (req, res) => {
  const data = await responseService.submitResponse(
    req.validated.params.promptId,
    req.user,
    req.validated.body.responseText
  );
  sendSuccess(res, { statusCode: 201, data });
});

export const listResponses = asyncHandler(async (req, res) => {
  const data = await responseService.listResponses({
    promptId: req.validated.params.promptId,
    scope: req.validated.query.scope,
    search: req.validated.query.search,
    sortBy: req.validated.query.sortBy,
    user: req.user,
    page: req.validated.query.page,
    limit: req.validated.query.limit,
  });
  sendSuccess(res, { data });
});

export const likeResponse = asyncHandler(async (req, res) => {
  const data = await responseService.likeResponse(req.validated.params.id, req.user);
  sendSuccess(res, { statusCode: 201, data });
});

export const commentOnResponse = asyncHandler(async (req, res) => {
  const data = await responseService.commentOnResponse(
    req.validated.params.id,
    req.user,
    req.validated.body.commentText
  );
  sendSuccess(res, { statusCode: 201, data });
});

export const listComments = asyncHandler(async (req, res) => {
  const data = await responseService.listComments({
    responseId: req.validated.params.id,
    page: req.validated.query.page,
    limit: req.validated.query.limit,
  });
  sendSuccess(res, { data });
});
