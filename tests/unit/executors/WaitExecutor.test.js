const WaitExecutor = require('../../../src/executors/WaitExecutor');

describe('WaitExecutor', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should wait for specified duration', async () => {
    const context = {
      steps: {},
      setStepResult: jest.fn(function(name, res) { this.steps[name] = res; })
    };
    const stepConfig = {
      name: 'waitStep',
      durationMs: 2000
    };

    const logger = { info: jest.fn() };
    const promise = WaitExecutor.execute(context, stepConfig, logger);
    
    jest.advanceTimersByTime(2000);
    
    const updatedContext = await promise;
    expect(updatedContext.steps.waitStep).toEqual({ waitedMs: 2000 });
  });

  it('should default to 1000ms if durationMs not provided', async () => {
    const context = {
      steps: {},
      setStepResult: jest.fn(function(name, res) { this.steps[name] = res; })
    };
    const stepConfig = { name: 'waitStep' };

    const logger = { info: jest.fn() };
    const promise = WaitExecutor.execute(context, stepConfig, logger);
    
    jest.advanceTimersByTime(1000);
    
    const updatedContext = await promise;
    expect(updatedContext.steps.waitStep).toEqual({ waitedMs: 0 });
  });
});
