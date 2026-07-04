const StepExecutor = require('./StepExecutor');

/**
 * stepConfig shape: { name, type: "WAIT", durationMs: 2000 }
 * Capped at 30s so a bad config can't hang a request indefinitely.
 */
const MAX_WAIT_MS = 30000;

class WaitExecutor extends StepExecutor {
  async execute(context, stepConfig, logger) {
    const durationMs = Math.min(stepConfig.durationMs || 0, MAX_WAIT_MS);
    logger.info('wait step started', { stepName: stepConfig.name, durationMs });
    await new Promise((resolve) => {
      setTimeout(resolve, durationMs);
    });
    context.setStepResult(stepConfig.name, { waitedMs: durationMs });
    return context;
  }
}

module.exports = new WaitExecutor();
