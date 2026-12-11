import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';

export const notFoundHandler = (req, res, next) => next(new ApiError(404, `Route ${req.method} ${req.originalUrl} not found`));

export function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Internal server error';
  if (err.name === 'ValidationError') status = 400;
  if (err.name === 'CastError') { status = 400; message = 'Invalid identifier'; }
  if (err.code === 11000) { status = 409; message = 'Duplicate value'; }
  if (status >= 500) { logger.error(err); if (env.isProd) message = 'Internal server error'; }
  res.status(status).json({ error: { message, details: err.details } });
}
