import ApiError from '../utils/ApiError.js';
import { MESSAGES } from '../constants/index.js';

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.slice(1).join('.'),
      message: issue.message,
    }));
    return next(ApiError.badRequest(MESSAGES.VALIDATION_FAILED, details));
  }

  req.validated = result.data;
  next();
};

export default validate;
