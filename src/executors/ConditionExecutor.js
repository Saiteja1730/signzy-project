const StepExecutor = require('./StepExecutor');
const { evaluateCondition } = require('../utils/ExpressionEvaluator');

/**
 * Requires WorkflowEngine lazily (inside execute, not at module load) to
 * avoid a circular require: WorkflowEngine needs the executor registry,
 * and CONDITION needs to recurse back into the engine to run its nested
 * `then` steps.
 */
class ConditionExecutor extends StepExecutor {
  async execute(context, stepConfig, logger) {
    const isTrue = evaluateCondition(stepConfig.condition, context.toTemplateScope());
    logger.info('condition evaluated', { stepName: stepConfig.name, condition: stepConfig.condition, result: isTrue });

    const nestedSteps = isTrue ? stepConfig.then : stepConfig.else;
    if (Array.isArray(nestedSteps) && nestedSteps.length) {
       
      const engine = require('../engine/WorkflowEngine');
      await engine.runSteps(nestedSteps, context, logger);
    }

    context.setStepResult(stepConfig.name, { conditionResult: isTrue });
    return context;
  }
}

module.exports = new ConditionExecutor();
