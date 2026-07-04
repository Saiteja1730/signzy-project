const jwt = require('jsonwebtoken');
const config = require('../config');
const { AuthError } = require('../utils/ApiError');

/**
 * Minimal by design: this is a demo/admin login, not a full user system.
 * Swap this for a real UserRepository-backed check without touching
 * anything else -- controllers/middlewares only depend on this interface.
 */
class AuthService {
  async login(username, password) {
    const validUser = process.env.ADMIN_USERNAME || 'admin';
    const validPassword = process.env.ADMIN_PASSWORD || 'admin123';

    if (username !== validUser || password !== validPassword) {
      throw new AuthError('Invalid credentials');
    }

    const token = jwt.sign({ sub: username, role: 'admin' }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    });

    return { token, expiresIn: config.jwtExpiresIn };
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, config.jwtSecret);
    } catch (err) {
      throw new AuthError('Invalid or expired token');
    }
  }
}

module.exports = new AuthService();
