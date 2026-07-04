const authService = require('../services/AuthService');
const config = require('../config');
const { AuthError } = require('../utils/ApiError');

/**
 * Accepts EITHER:
 *   Authorization: Bearer <jwt>
 *   x-api-key: <key from config.apiKeys>
 * Either is sufficient -- this suits a platform where some clients are
 * humans (admin UI, JWT) and others are machine-to-machine (API key).
 */
module.exports = function authMiddleware(req, res, next) {
  const apiKey = req.headers['x-api-key'];
  if (apiKey && config.apiKeys.includes(apiKey)) {
    req.auth = { type: 'apiKey' };
    return next();
  }

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length);
    req.auth = { type: 'jwt', ...authService.verifyToken(token) };
    return next();
  }

  return next(new AuthError('Missing or invalid credentials. Provide a Bearer token or x-api-key header.'));
};
