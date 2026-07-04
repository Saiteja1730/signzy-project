/**
 * Every step type implements this interface. The engine never branches on
 * step type itself -- it only calls factory.get(step.type).execute(...).
 * Adding a new step type means adding a new subclass + one registry entry
 * (see StepExecutorFactory), nothing else in the engine changes.
 */
class StepExecutor {
  // eslint-disable-next-line no-unused-vars
  async execute(context, stepConfig, logger) {
    throw new Error('execute() must be implemented by a StepExecutor subclass');
  }
}

module.exports = StepExecutor;
