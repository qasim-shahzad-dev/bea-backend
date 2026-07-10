import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as authService from '../services/auth.service.js';
import env from '../config/env.js';
import { AUTH, MESSAGES } from '../constants/index.js';

const cookieOptions = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const setAuthCookie = (res, token) => {
  res.cookie(AUTH.COOKIE_NAME, token, cookieOptions);
};

export const requestMagicLink = asyncHandler(async (req, res) => {
  const { email } = req.validated.body;
  const magicLink = await authService.requestMagicLink(email);
  sendSuccess(res, {
    message: MESSAGES.MAGIC_LINK_SENT,
    data: magicLink ? { magicLink } : null,
  });
});

export const verifyMagicLink = asyncHandler(async (req, res) => {
  const { token: rawToken } = req.validated.query;
  const { user, token } = await authService.verifyMagicLink(rawToken);

  setAuthCookie(res, token);
  sendSuccess(res, {
    message: MESSAGES.LOGIN_SUCCESS,
    data: { token, user: authService.toPublicUser(user) },
  });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;
  const { user, token } = await authService.adminLogin(email, password);

  setAuthCookie(res, token);
  sendSuccess(res, {
    message: MESSAGES.LOGIN_SUCCESS,
    data: { token, user: authService.toPublicUser(user) },
  });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(AUTH.COOKIE_NAME, { ...cookieOptions, maxAge: undefined });
  sendSuccess(res, { message: MESSAGES.LOGOUT_SUCCESS });
});

export const me = asyncHandler(async (req, res) => {
  sendSuccess(res, { data: { user: authService.toPublicUser(req.user) } });
});
