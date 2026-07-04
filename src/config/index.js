require('dotenv').config();

/**
 * Single source of truth for "how this process is configured to run".
 * Distinct from workflow configuration, which is data that lives in MongoDB.
 */
module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/orchestration_platform',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  aiProviderApiKey: process.env.AI_PROVIDER_API_KEY || process.env.GEMINI_API_KEY,
  apiKeys: (process.env.API_KEYS || '').split(',').filter(Boolean),
  logLevel: process.env.LOG_LEVEL || 'info',
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 100,
  },
};
