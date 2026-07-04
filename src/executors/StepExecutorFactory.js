const apiCallExecutor = require('./ApiCallExecutor');
const conditionExecutor = require('./ConditionExecutor');
const transformExecutor = require('./TransformExecutor');
const mergeExecutor = require('./MergeExecutor');
const returnExecutor = require('./ReturnExecutor');
const logExecutor = require('./LogExecutor');
const waitExecutor = require('./WaitExecutor');
const { ConfigurationError } = require('../utils/ApiError');

/**
 * The engine loop never contains a switch/if-else on step type. It only
 * ever calls StepExecutorFactory.get(step.type). Adding a new step type
 * (or a plugin-supplied one, per the architecture's extension point) means
 * registering one more entry here -- the engine itself never changes.
 */
const registry = {
  API_CALL: apiCallExecutor,
  CONDITION: conditionExecutor,
  TRANSFORM: transformExecutor,
  MERGE: mergeExecutor,
  RETURN: returnExecutor,
  LOG: logExecutor,
  WAIT: waitExecutor,
};

class StepExecutorFactory {
  get(stepType) {
    const executor = registry[stepType];
    if (!executor) {
      throw new ConfigurationError(`No executor registered for step type '${stepType}'`);
    }
    return executor;
  }

  /** Allows registering additional/custom step types at runtime (plugin architecture extension point). */
  register(stepType, executorInstance) {
    registry[stepType] = executorInstance;
  }
}

module.exports = new StepExecutorFactory();
