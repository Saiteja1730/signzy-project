const StepExecutor = require('./StepExecutor');
const { ConfigurationError } = require('../utils/ApiError');

/**
 * stepConfig shape: { name, type: "MERGE", sources: ["callVendorA", "fetchGst"] }
 */
class MergeExecutor extends StepExecutor {
  async execute(context, stepConfig) {
    const sources = stepConfig.sources || [];
    const merged = {};

    for (const sourceName of sources) {
      const sourceResult = context.steps[sourceName];
      if (sourceResult === undefined) {
        throw new ConfigurationError(`MERGE step '${stepConfig.name}' references unknown step '${sourceName}'`);
      }
      Object.assign(merged, sourceResult);
    }

    context.setStepResult(stepConfig.name, merged);
    return context;
  }
}

module.exports = new MergeExecutor();
