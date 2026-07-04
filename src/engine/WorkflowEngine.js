const stepExecutorFactory = require('../executors/StepExecutorFactory');

/**
 * The engine is deliberately generic: it never hardcodes a workflow name,
 * vendor, or field. It only knows how to walk a list of step configs and
 * delegate each to whatever executor the factory returns for that type.
 */
class WorkflowEngine {
  /**
   * Runs a top-level workflow. Exists as a distinct entry point from
   * runSteps() for clarity at call sites (services call run(), CONDITION
   * steps recurse via runSteps()) even though the body is the same.
   */
  async run(steps, context, logger) {
    await this.runSteps(steps, context, logger);
    return context;
  }

  /**
   * Executes a list of steps in order against a shared context. Used both
   * for the top-level step list and for nested `then`/`else` lists inside
   * CONDITION steps -- recursion happens through this same method.
   */
  async runSteps(steps, context, logger) {
    for (const stepConfig of steps) {
      if (context.shortCircuited) break;

      const executor = stepExecutorFactory.get(stepConfig.type);
      const startedAt = new Date();

      try {
        await executor.execute(context, stepConfig, logger);
        context.recordStepLog({
          stepName: stepConfig.name,
          type: stepConfig.type,
          status: 'SUCCESS',
          startedAt,
        });
      } catch (err) {
        context.recordStepLog({
          stepName: stepConfig.name,
          type: stepConfig.type,
          status: 'FAILED',
          startedAt,
          error: err.message,
        });

        if (stepConfig.onError === 'CONTINUE') {
          logger.warn('step failed, continuing per onError policy', { stepName: stepConfig.name, error: err.message });
          continue;
        }
        // Default policy is FAIL: abort the whole workflow, let the caller's
        // try/catch (WorkflowService) persist the log and translate the error.
        throw err;
      }
    }
    return context;
  }
}

module.exports = new WorkflowEngine();
