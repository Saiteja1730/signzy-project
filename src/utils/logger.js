const winston = require('winston');
const path = require('path');

const { combine, timestamp, json, printf, colorize } = winston.format;

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Console format: human-readable during local development.
 * File/production format: structured JSON, so logs can be parsed/queried later
 * (e.g. shipped to an ELK stack) without any changes here.
 */
const consoleFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  printf(({ level, message, timestamp: ts, requestId, ...meta }) => {
    const reqPart = requestId ? `[${requestId}] ` : '';
    const metaPart = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${ts} ${level}: ${reqPart}${message}${metaPart}`;
  }),
);

const fileFormat = combine(timestamp(), json());

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: fileFormat,
  defaultMeta: { service: 'orchestration-platform' },
  transports: [
    new winston.transports.File({
      filename: path.join(__dirname, '..', 'logs', 'error.log'),
      level: 'error',
    }),
    new winston.transports.File({
      filename: path.join(__dirname, '..', 'logs', 'combined.log'),
    }),
  ],
});

// Console output is verbose/colorized locally, quieter in production.
logger.add(
  new winston.transports.Console({
    format: isProduction ? fileFormat : consoleFormat,
  }),
);

/**
 * Returns a logger bound to a single requestId, so every downstream call
 * (controller -> service -> engine -> executor) can log without threading
 * requestId through every log call manually.
 *
 * Usage: const log = logger.forRequest(requestId); log.info('step started', { stepName });
 */
logger.forRequest = (requestId) => logger.child({ requestId });

module.exports = logger;
