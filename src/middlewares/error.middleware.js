import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';
import { MESSAGES } from '../constants/index.js';

export const notFoundHandler = (req, res, next) => {
  next(ApiError.notFound(MESSAGES.NOT_FOUND));
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (!env.isProduction) {
    console.error(`[API Error] ${err.statusCode || 500} - ${err.message}`);
    if (err.details) {
      console.error('[Error Details]', err.details);
    }
    if (err.stack) {
      console.error(err.stack);
    }
  }

  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      details: err.details || undefined,
    });
  }

  if (env.isProduction) {
    console.error(err);
  }
  return res.status(500).json({
    success: false,
    message: MESSAGES.INTERNAL_ERROR,
    ...(env.isProduction ? {} : { error: err.message }),
  });
};
