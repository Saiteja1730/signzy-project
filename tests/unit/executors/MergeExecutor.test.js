const MergeExecutor = require('../../../src/executors/MergeExecutor');

describe('MergeExecutor', () => {
  it('should merge outputs from multiple sources into one object', async () => {
    const context = {
      steps: {
        source1: { a: 1, b: 2 },
        source2: { b: 3, c: 4 },
        source3: { d: 5 }
      },
      setStepResult: jest.fn(function(name, res) { this.steps[name] = res; })
    };
    
    const stepConfig = {
      name: 'mergedOutput',
      sources: ['source1', 'source2', 'source3']
    };

    const updatedContext = await MergeExecutor.execute(context, stepConfig);

    // b should be overwritten by source2 (b: 3)
    expect(updatedContext.steps.mergedOutput).toEqual({
      a: 1,
      b: 3,
      c: 4,
      d: 5
    });
  });

  it('should throw ConfigurationError for non-existent sources', async () => {
    const context = {
      steps: {
        source1: { a: 1 }
      },
      setStepResult: jest.fn(function(name, res) { this.steps[name] = res; })
    };
    
    const stepConfig = {
      name: 'mergedOutput',
      sources: ['source1', 'missingSource']
    };

    await expect(MergeExecutor.execute(context, stepConfig)).rejects.toThrow(/references unknown step 'missingSource'/);
  });

  it('should create an empty object if no sources provided', async () => {
    const context = { steps: {}, setStepResult: jest.fn(function(name, res) { this.steps[name] = res; }) };
    const stepConfig = { name: 'mergedOutput' };

    const updatedContext = await MergeExecutor.execute(context, stepConfig);

    expect(updatedContext.steps.mergedOutput).toEqual({});
  });
});
