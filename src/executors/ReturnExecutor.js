const StepExecutor = require('./StepExecutor');
const templateTransformer = require('../transformers/TemplateTransformer');

/**
 * stepConfig shape: { name, type: "RETURN", response: { ... template ... } }
 * Sets context.shortCircuited so WorkflowEngine.runSteps stops processing
 * any steps that follow, at any nesting level.
 */
class ReturnExecutor extends StepExecutor {
  async execute(context, stepConfig) {
    context.returnValue = templateTransformer.resolve(stepConfig.response || {}, context.toTemplateScope());
    context.shortCircuited = true;
    context.setStepResult(stepConfig.name, context.returnValue);
    return context;
  }
}

module.exports = new ReturnExecutor();
