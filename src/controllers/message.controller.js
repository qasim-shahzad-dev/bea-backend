import * as messageService from '../services/message.service.js';
import { sendSuccess } from '../utils/response.js';
import asyncHandler from '../utils/asyncHandler.js';

export const sendMessage = asyncHandler(async (req, res) => {
  const message = await messageService.sendMessage({
    ...req.validated.body,
    adminId: req.user.id,
  });
  sendSuccess(res, { statusCode: 201, message: 'Message sent successfully.', data: message });
});

export const listMessages = asyncHandler(async (req, res) => {
  const data = await messageService.listMessages(req.validated.query);
  sendSuccess(res, { data });
});
