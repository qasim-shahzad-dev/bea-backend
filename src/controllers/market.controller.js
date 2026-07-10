import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as marketService from '../services/market.service.js';

export const create = asyncHandler(async (req, res) => {
  const data = await marketService.createMarket(req.validated.body);
  sendSuccess(res, {
    statusCode: 201,
    data,
  });
});

export const getById = asyncHandler(async (req, res) => {
  const data = await marketService.getMarketById(req.validated.params.id);
  sendSuccess(res, { data });
});

export const update = asyncHandler(async (req, res) => {
  const data = await marketService.updateMarket(req.validated.params.id, req.validated.body);
  sendSuccess(res, { data });
});

export const deleteById = asyncHandler(async (req, res) => {
  const data = await marketService.deleteMarket(req.validated.params.id);
  sendSuccess(res, { data });
});

export const list = asyncHandler(async (req, res) => {
  const data = await marketService.listMarkets(req.validated.query);
  sendSuccess(res, { data });
});

export const listAll = asyncHandler(async (req, res) => {
  const data = await marketService.listAllMarkets();
  sendSuccess(res, { data });
});
