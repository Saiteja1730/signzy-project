/**
 * Intentionally simple (in-memory counters, not Prometheus histograms) --
 * enough to satisfy the "metrics endpoint" bonus without adding a
 * dependency. Swap for prom-client later without touching call sites if
 * real observability is needed.
 */
const state = {
  totalRequests: 0,
  totalErrors: 0,
  startedAt: new Date(),
  routeCounts: {},
};

function metricsMiddleware(req, res, next) {
  state.totalRequests += 1;
  const routeKey = `${req.method} ${req.path}`;
  state.routeCounts[routeKey] = (state.routeCounts[routeKey] || 0) + 1;

  res.on('finish', () => {
    if (res.statusCode >= 500) state.totalErrors += 1;
  });

  next();
}

function getMetrics() {
  return {
    uptimeSeconds: Math.floor((Date.now() - state.startedAt.getTime()) / 1000),
    totalRequests: state.totalRequests,
    totalErrors: state.totalErrors,
    routeCounts: state.routeCounts,
  };
}

module.exports = { metricsMiddleware, getMetrics };
