const StepExecutor = require('./StepExecutor');
const templateTransformer = require('../transformers/TemplateTransformer');

/**
 * stepConfig shape: { name, type: "LOG", message: "Reached checkpoint {{steps.x.y}}" }
 */
class LogExecutor extends StepExecutor {
  async execute(context, stepConfig, logger) {
    const message = templateTransformer.resolve(stepConfig.message || stepConfig.name, context.toTemplateScope());
    logger.info(`[workflow log] ${message}`, { stepName: stepConfig.name });
    context.setStepResult(stepConfig.name, { logged: true });
    return context;
  }
}

module.exports = new LogExecutor();
