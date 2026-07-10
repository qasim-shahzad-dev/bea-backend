import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyJwt } from '../utils/token.util.js';
import { AUTH, MESSAGES, ROLES } from '../constants/index.js';

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7);
  }
  return req.cookies?.[AUTH.COOKIE_NAME] || null;
};

export const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw ApiError.unauthorized(MESSAGES.UNAUTHORIZED);
  }

  let payload;
  try {
    payload = verifyJwt(token);
  } catch {
    throw ApiError.unauthorized(MESSAGES.UNAUTHORIZED);
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) {
    throw ApiError.unauthorized(MESSAGES.UNAUTHORIZED);
  }

  req.user = user;
  next();
});

export const authorize = (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(ApiError.forbidden(MESSAGES.FORBIDDEN));
    }
    next();
  };

export const adminOnly = authorize(ROLES.ADMIN);
export const ambassadorOnly = authorize(ROLES.AMBASSADOR, ROLES.ADMIN);
