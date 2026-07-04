const LlmClient = require('../utils/LlmClient');
const { ValidationError } = require('../utils/ApiError');

class AiEnhancementService {
  async suggestImprovements(config) {
    const systemInstruction = `You are an expert API Orchestration architect. Analyze the given WorkflowConfig JSON and suggest 3-5 concrete improvements. Look for missing retries on API_CALLs, missing validation rules, missing error handling, or parallelization opportunities. Respond in plain text.`;
    try {
      const response = await LlmClient.complete(`${systemInstruction}\n\nWorkflowConfig:\n${JSON.stringify(config, null, 2)}`);
      return response;
    } catch (e) {
      throw new ValidationError('Failed to generate suggestions', [e.message]);
    }
  }

  async explainWorkflow(config) {
    const systemInstruction = `You are a technical writer. Explain this WorkflowConfig JSON in simple, step-by-step plain English so a non-technical manager can understand what it does. Format it as a clear numbered list of steps.`;
    try {
      const response = await LlmClient.complete(`${systemInstruction}\n\nWorkflowConfig:\n${JSON.stringify(config, null, 2)}`);
      return response;
    } catch (e) {
      throw new ValidationError('Failed to explain workflow', [e.message]);
    }
  }

  async generateTestCases(config) {
    const systemInstruction = `You are a QA Engineer. Based on this WorkflowConfig JSON, generate 3 sample JSON request payloads that would be useful for testing this endpoint. Include one positive test case and two negative test cases. Respond with ONLY valid JSON containing an array of test cases like this: [{"name": "...", "payload": {...}}]`;
    try {
      let response = await LlmClient.complete(`${systemInstruction}\n\nWorkflowConfig:\n${JSON.stringify(config, null, 2)}`);
      response = response.trim();
      if (response.startsWith('```json')) response = response.replace(/^```json\n/, '').replace(/\n```$/, '');
      if (response.startsWith('```')) response = response.replace(/^```\n/, '').replace(/\n```$/, '');
      return JSON.parse(response);
    } catch (e) {
      throw new ValidationError('Failed to generate test cases', [e.message]);
    }
  }
}

module.exports = new AiEnhancementService();
