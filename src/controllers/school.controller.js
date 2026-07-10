import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as schoolService from '../services/school.service.js';

export const create = asyncHandler(async (req, res) => {
  const data = await schoolService.createSchool(req.validated.body);
  sendSuccess(res, {
    statusCode: 201,
    data,
  });
});

export const getById = asyncHandler(async (req, res) => {
  const data = await schoolService.getSchoolById(req.validated.params.id);
  sendSuccess(res, { data });
});

export const update = asyncHandler(async (req, res) => {
  const data = await schoolService.updateSchool(req.validated.params.id, req.validated.body);
  sendSuccess(res, { data });
});

export const deleteById = asyncHandler(async (req, res) => {
  const data = await schoolService.deleteSchool(req.validated.params.id);
  sendSuccess(res, { data });
});

export const list = asyncHandler(async (req, res) => {
  const data = await schoolService.listSchools(req.validated.query);
  sendSuccess(res, { data });
});

export const listAll = asyncHandler(async (req, res) => {
  const data = await schoolService.listAllSchools(req.query);
  sendSuccess(res, { data });
});
