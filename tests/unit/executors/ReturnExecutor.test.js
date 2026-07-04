const ReturnExecutor = require('../../../src/executors/ReturnExecutor');
const templateTransformer = require('../../../src/transformers/TemplateTransformer');

jest.mock('../../../src/transformers/TemplateTransformer');

describe('ReturnExecutor', () => {
  it('should set shortCircuited flag and transform result', async () => {
    const context = { 
      steps: {}, 
      toTemplateScope: () => ({ steps: {} }),
      setStepResult: jest.fn(function(name, res) { this.steps[name] = res; })
    };
    const stepConfig = {
      name: 'earlyReturn',
      response: { status: 'FAILED' }
    };

    templateTransformer.resolve.mockReturnValue({ status: 'FAILED' });

    const updatedContext = await ReturnExecutor.execute(context, stepConfig);

    expect(templateTransformer.resolve).toHaveBeenCalledWith(stepConfig.response, expect.any(Object));
    expect(updatedContext.steps.earlyReturn).toEqual({ status: 'FAILED' });
    expect(updatedContext.shortCircuited).toBe(true);
  });
});
