const multer = require('multer');
const { ZodError } = require('zod');
const config = require('../config/env');
const { getLogger } = require('../utils/logger');

const logger = getLogger('middleware.errorHandler');

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error.';

  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = `File too large. Maximum size is ${config.MAX_UPLOAD_MB} MB.`;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = err.errors.map((e) => e.message).join('; ');
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join('; ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value for ${field}.`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token.';
  }

  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${statusCode}: ${message}`);
  }

  return res.status(statusCode).json({
    success: false,
    data: null,
    error: message,
  });
}

module.exports = errorHandler;
