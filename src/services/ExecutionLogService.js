const executionLogRepository = require('../repositories/ExecutionLogRepository');
const logger = require('../utils/logger');

class ExecutionLogService {
  /**
   * @param {ExecutionContext} context
   * @param {Object} workflow
   * @param {'SUCCESS'|'FAILED'} outcome - the overall result of engine.run()
   */
  async persist(context, workflow, outcome) {
    const hasFailedStep = context.stepLogs.some((s) => s.status === 'FAILED');
    // A workflow that finished (outcome SUCCESS) but had a step marked
    // onError: CONTINUE that actually failed is PARTIAL, not a clean SUCCESS.
    const overallStatus = outcome === 'FAILED' ? 'FAILED' : hasFailedStep ? 'PARTIAL' : 'SUCCESS';

    const finishedAt = new Date();

    try {
      await executionLogRepository.create({
        requestId: context.requestId,
        workflowId: context.workflowId,
        endpoint: context.endpoint,
        overallStatus,
        startedAt: context.startedAt,
        finishedAt,
        durationMs: finishedAt.getTime() - context.startedAt.getTime(),
        steps: context.stepLogs,
      });
    } catch (err) {
      // Logging must never take down the request itself.
      logger.error('failed to persist execution log', { requestId: context.requestId, error: err.message });
    }
  }
}

module.exports = new ExecutionLogService();
