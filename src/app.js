const express = require('express');
const requestIdMiddleware = require('./middlewares/requestId.middleware');
const rateLimiter = require('./middlewares/rateLimiter.middleware');
const errorHandler = require('./middlewares/errorHandler.middleware');
const { metricsMiddleware, getMetrics } = require('./middlewares/metrics.middleware');
const mountSwagger = require('./config/swagger');

const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const workflowRoutes = require('./routes/workflow.routes');

/**
 * Building the app in its own module (not server.js) means tests can
 * `require('./app')` and hit it with supertest without opening a real port
 * or connecting to Mongo twice.
 */
function createApp() {
  const app = express();

const path = require('path');

  app.use(express.json({ limit: '50mb' }));
  app.use(express.static(path.join(__dirname, '../public')));
  app.use(requestIdMiddleware);
  app.use(rateLimiter);
  app.use(metricsMiddleware);

  mountSwagger(app);

  app.get('/health', (req, res) => res.json({ status: 'ok', requestId: req.requestId }));
  app.get('/metrics', (req, res) => res.json(getMetrics()));

  // Reserved prefixes take precedence over dynamically configured endpoints.
  app.use('/auth', authRoutes);
  app.use('/admin', adminRoutes);

  // Catch-all: resolves whatever WorkflowConfig matches the request at runtime.
  app.use('/', workflowRoutes);

  // Must be registered last -- Express identifies error middleware by arity (err, req, res, next).
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
