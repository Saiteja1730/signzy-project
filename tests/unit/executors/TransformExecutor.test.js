const TransformExecutor = require('../../../src/executors/TransformExecutor');
const templateTransformer = require('../../../src/transformers/TemplateTransformer');

jest.mock('../../../src/transformers/TemplateTransformer');

describe('TransformExecutor', () => {
  it('should transform data and save to context', async () => {
    const context = { 
      steps: {}, 
      toTemplateScope: () => ({ steps: {} }),
      setStepResult: jest.fn(function(name, res) { this.steps[name] = res; })
    };
    const stepConfig = {
      name: 'transformData',
      mapping: { result: '{{request.body.val}}' }
    };

    templateTransformer.resolve.mockReturnValue({ result: 'test' });

    const updatedContext = await TransformExecutor.execute(context, stepConfig);

    expect(templateTransformer.resolve).toHaveBeenCalledWith(stepConfig.mapping, expect.any(Object));
    expect(updatedContext.steps.transformData).toEqual({ result: 'test' });
  });
});
