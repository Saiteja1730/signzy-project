const StepExecutor = require('./StepExecutor');
const templateTransformer = require('../transformers/TemplateTransformer');

/**
 * Derives a new step output purely from data already in the context --
 * useful for computed fields that don't need a fresh vendor call, e.g.
 * combining two prior fields or reformatting a value for the final response.
 *
 * stepConfig shape: { name, type: "TRANSFORM", mapping: { ... } }
 */
class TransformExecutor extends StepExecutor {
  async execute(context, stepConfig) {
    const result = templateTransformer.resolve(stepConfig.mapping || {}, context.toTemplateScope());
    context.setStepResult(stepConfig.name, result);
    return context;
  }
}

module.exports = new TransformExecutor();
