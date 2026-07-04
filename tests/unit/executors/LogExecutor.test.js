const LogExecutor = require('../../../src/executors/LogExecutor');
const templateTransformer = require('../../../src/transformers/TemplateTransformer');

jest.mock('../../../src/transformers/TemplateTransformer');

describe('LogExecutor', () => {
  it('should log the transformed message', async () => {
    const context = {
      steps: {},
      toTemplateScope: () => ({ steps: {} }),
      setStepResult: jest.fn(function(name, res) { this.steps[name] = res; })
    };
    const stepConfig = {
      name: 'logStep',
      message: 'Hello {{request.body.name}}'
    };
    const logger = { info: jest.fn() };

    templateTransformer.resolve.mockReturnValue('Hello World');

    const updatedContext = await LogExecutor.execute(context, stepConfig, logger);

    expect(templateTransformer.resolve).toHaveBeenCalledWith(stepConfig.message, expect.any(Object));
    expect(logger.info).toHaveBeenCalledWith('[workflow log] Hello World', { stepName: 'logStep' });
    expect(updatedContext.steps.logStep).toEqual({ logged: true });
  });
});
