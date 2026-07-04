/**
 * Wraps an async Express handler so rejected promises are forwarded to
 * next(err) automatically -- keeps controllers free of repetitive try/catch,
 * and guarantees every error reaches the centralized error middleware.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
