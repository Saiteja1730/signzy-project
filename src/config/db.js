const mongoose = require('mongoose');
const config = require('./index');
const logger = require('../utils/logger');

async function connectDB() {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(config.mongoUri);
    logger.info('MongoDB connected', { uri: config.mongoUri });
  } catch (err) {
    logger.error('MongoDB connection failed', { error: err.message });
    // Fail fast: the platform is useless without its config store.
    process.exit(1);
  }

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });
}

module.exports = connectDB;
