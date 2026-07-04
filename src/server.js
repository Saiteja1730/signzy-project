const createApp = require('./app');
const connectDB = require('./config/db');
const config = require('./config');
const logger = require('./utils/logger');

async function start() {
  await connectDB();
  const app = createApp();

  const server = app.listen(config.port, () => {
    logger.info(`Server listening on port ${config.port}`, { env: config.env });
  });

  const shutdown = (signal) => {
    logger.info(`${signal} received, shutting down gracefully`);
    server.close(() => process.exit(0));
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  logger.error('Fatal error during startup', { error: err.message });
  process.exit(1);
});
