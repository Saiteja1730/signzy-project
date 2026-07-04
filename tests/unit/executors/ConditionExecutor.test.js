const ConditionExecutor = require('../../../src/executors/ConditionExecutor');
const { evaluateCondition } = require('../../../src/utils/expressionEvaluator');
const engine = require('../../../src/engine/WorkflowEngine');

jest.mock('../../../src/utils/expressionEvaluator');
jest.mock('../../../src/engine/WorkflowEngine');

describe('ConditionExecutor', () => {
  let context;
  let logger;

  beforeEach(() => {
    context = { 
      steps: {}, 
      toTemplateScope: () => ({ steps: {} }),
      setStepResult: jest.fn(function(name, res) { this.steps[name] = res; })
    };
    logger = { info: jest.fn() };
    jest.clearAllMocks();
  });

  it('should run "then" steps if condition is true', async () => {
    evaluateCondition.mockReturnValue(true);
    const stepConfig = {
      name: 'checkValid',
      condition: 'steps.prev.isValid === true',
      then: [{ name: 'nestedStep', type: 'LOG' }]
    };

    const result = await ConditionExecutor.execute(context, stepConfig, logger);

    expect(evaluateCondition).toHaveBeenCalledWith(stepConfig.condition, expect.any(Object));
    expect(engine.runSteps).toHaveBeenCalledWith(stepConfig.then, context, logger);
    expect(result.steps.checkValid).toEqual({ conditionResult: true });
  });

  it('should not run "then" steps if condition is false', async () => {
    evaluateCondition.mockReturnValue(false);
    const stepConfig = {
      name: 'checkValid',
      condition: 'steps.prev.isValid === true',
      then: [{ name: 'nestedStep', type: 'LOG' }]
    };

    const result = await ConditionExecutor.execute(context, stepConfig, logger);

    expect(evaluateCondition).toHaveBeenCalledWith(stepConfig.condition, expect.any(Object));
    expect(engine.runSteps).not.toHaveBeenCalled();
    expect(result.steps.checkValid).toEqual({ conditionResult: false });
  });
});
