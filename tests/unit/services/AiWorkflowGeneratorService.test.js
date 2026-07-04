const aiWorkflowGeneratorService = require('../../../src/services/AiWorkflowGeneratorService');
const LlmClient = require('../../../src/utils/LlmClient');
const vendorService = require('../../../src/services/VendorService');
const WorkflowConfigLinter = require('../../../src/validators/WorkflowConfigLinter');

jest.mock('../../../src/utils/LlmClient');
jest.mock('../../../src/services/VendorService');
jest.mock('../../../src/validators/WorkflowConfigLinter');

describe('AiWorkflowGeneratorService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    vendorService.list.mockResolvedValue([{ name: 'VendorA' }, { name: 'VendorB' }]);
  });

  it('should return valid config on first try', async () => {
    const validConfig = { name: 'test', endpoint: '/test', method: 'POST', version: 'v1', isActive: true, steps: [], response: {} };
    LlmClient.complete.mockResolvedValue(JSON.stringify(validConfig));
    WorkflowConfigLinter.validateThrows.mockImplementation(() => {});

    const result = await aiWorkflowGeneratorService.generateWorkflow('do something');

    expect(result).toEqual(validConfig);
    expect(LlmClient.complete).toHaveBeenCalledTimes(1);
  });

  it('should retry if validation fails and succeed', async () => {
    const invalidConfig = { name: 'test' };
    const validConfig = { name: 'test', endpoint: '/test', method: 'POST', version: 'v1', isActive: true, steps: [], response: {} };
    
    LlmClient.complete
      .mockResolvedValueOnce(JSON.stringify(invalidConfig))
      .mockResolvedValueOnce(JSON.stringify(validConfig));

    WorkflowConfigLinter.validateThrows
      .mockImplementationOnce(() => { throw { details: ['Missing fields'] }; })
      .mockImplementationOnce(() => {});

    const result = await aiWorkflowGeneratorService.generateWorkflow('do something');

    expect(result).toEqual(validConfig);
    expect(LlmClient.complete).toHaveBeenCalledTimes(2);
  });

  it('should throw if retry also fails', async () => {
    const invalidConfig = { name: 'test' };
    
    LlmClient.complete.mockResolvedValue(JSON.stringify(invalidConfig));

    WorkflowConfigLinter.validateThrows.mockImplementation(() => { throw { details: ['Missing fields'] }; });

    await expect(aiWorkflowGeneratorService.generateWorkflow('do something'))
      .rejects.toThrow('LLM failed to generate a valid workflow after retry');

    expect(LlmClient.complete).toHaveBeenCalledTimes(2);
  });
});
