class StepExecutorFactory {
  /**
   * Retrieves the executor instance for a given step type.
   * Uses lazy-loading (deferred require) to prevent circular dependencies 
   * and missing file errors during initialization/bootstrapping.
   */
  get(type) {
    const registry = {
      API_CALL: () => require('../executors/ApiCallExecutor'),
      CONDITION: () => require('../executors/ConditionExecutor'),
      TRANSFORM: () => require('../executors/TransformExecutor'),
      MERGE: () => require('../executors/MergeExecutor'),
      RETURN: () => require('../executors/ReturnExecutor'),
      LOG: () => require('../executors/LogExecutor'),
      WAIT: () => require('../executors/WaitExecutor')
    };

    if (registry[type]) {
      return registry[type]();
    }
    return null;
  }
}

module.exports = new StepExecutorFactory();
