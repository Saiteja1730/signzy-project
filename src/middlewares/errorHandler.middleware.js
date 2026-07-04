const { ApiError } = require('../utils/ApiError');
const logger = require('../utils/logger');

/**
 * The only place in the app that decides "what HTTP status/shape does an
 * error become". Every error, whether a typed ApiError from deep inside the
 * engine or an unexpected exception, funnels through here via next(err).
 */
 
module.exports = function errorHandler(err, req, res, next) {
  const isKnown = err instanceof ApiError;
  const statusCode = isKnown ? err.statusCode : 500;
  const code = isKnown ? err.code : 'INTERNAL_ERROR';

  const log = req.requestId ? logger.forRequest(req.requestId) : logger;
  log.error('request failed', { code, statusCode, message: err.message, stack: err.stack });

  res.status(statusCode).json({
    success: false,
    requestId: req.requestId || null,
    data: null,
    error: {
      code,
      message: err.message || 'Internal server error',
      details: isKnown ? err.details : undefined,
    },
  });
};
