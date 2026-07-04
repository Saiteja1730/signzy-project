const LlmClient = require('../utils/LlmClient');
const WorkflowConfigLinter = require('../validators/WorkflowConfigLinter');
const vendorService = require('./VendorService');
const { ValidationError } = require('../utils/ApiError');
const fs = require('fs');
const path = require('path');

class AiWorkflowGeneratorService {
  /**
   * Generates a WorkflowConfig JSON from a natural language prompt.
   * Uses Gemini to generate the JSON and validates it against the schema using ajv.
   */
  async generateWorkflow(prompt) {
    // Fetch all vendors to inform the LLM
    const vendors = await vendorService.list();
    const vendorNames = vendors.map(v => v.name).join(', ');

    // Load example configs for few-shot prompting
    const verifyPanPath = path.join(__dirname, '../configs/verify-pan.json');
    let verifyPanExample = '';
    if (fs.existsSync(verifyPanPath)) {
      verifyPanExample = fs.readFileSync(verifyPanPath, 'utf8');
    }

    const systemInstruction = `
You are an expert API Orchestration architect. Your job is to convert natural language descriptions of API workflows into a specific JSON configuration format.
The system is a configuration-driven API orchestrator.

The available vendor names are: ${vendorNames || 'None currently registered, make one up'}.

IMPORTANT: Since this is a demo environment, the mock vendors ONLY support the following specific API paths. You MUST map your generated steps to use these paths and NO OTHERS:
- /pan/verify (POST)
- /aadhaar/validate (POST)
- /kyc/enrich (POST)
- /document/detect-invalid (POST)
- /document/detect-type (POST)
- /document/validate-quality (POST)
- /document/extract-details (POST)
- /fraud/check (POST)
- /face/match (POST)
The JSON schema must contain:
{
  "name": "string",
  "endpoint": "string",
  "method": "POST|GET|PUT|DELETE",
  "version": "v1",
  "isActive": true,
  "validation": { "field": { "type": "string", "required": true } },
  "steps": [
    {
      "name": "stepName",
      "type": "API_CALL|CONDITION|TRANSFORM|MERGE|RETURN|LOG|WAIT",
      // ... other fields depending on type
    }
  ],
  "response": { "outputField": "{{steps.stepName.field}}" }
}

Types:
- API_CALL: needs "vendor", "path", "method", "requestMapping", "responseMapping".
- CONDITION: needs "condition" (e.g. "steps.call1.isValid === true"), "then" (array of steps), "else" (optional array of steps).
- MERGE: needs "sources" (array of step names).
- RETURN: needs "response" (object to return early).
- LOG: needs "message".
- TRANSFORM: needs "mapping".
- WAIT: needs "durationMs".

Templating syntax:
- {{request.body.field}}
- {{response.body.field}}
- {{steps.stepName.field}}

Respond ONLY with raw, valid JSON. Do not use markdown code blocks like \`\`\`json. Just output the JSON object.

Example Config:
${verifyPanExample}
`;

    let generatedJson;
    let configObj;

    try {
      generatedJson = await LlmClient.complete(`${systemInstruction}\n\nTask: ${prompt}`);
      generatedJson = generatedJson.trim();
      if (generatedJson.startsWith('```json')) {
        generatedJson = generatedJson.replace(/^```json\n/, '').replace(/\n```$/, '');
      }
      if (generatedJson.startsWith('```')) {
        generatedJson = generatedJson.replace(/^```\n/, '').replace(/\n```$/, '');
      }

      configObj = JSON.parse(generatedJson);
    } catch (error) {
      throw new ValidationError('Failed to parse JSON from LLM response', [error.message]);
    }

    try {
      WorkflowConfigLinter.validateThrows(configObj);
    } catch (error) {
      // Retry once if validation fails
      const retryPrompt = `${prompt}\n\nThe previous attempt failed validation: ${error.details.join(', ')}. Please fix the JSON and respond ONLY with raw JSON.`;
      
      try {
        let retryJson = await LlmClient.complete(`${systemInstruction}\n\nTask: ${retryPrompt}`);
        retryJson = retryJson.trim();
        if (retryJson.startsWith('```json')) retryJson = retryJson.replace(/^```json\n/, '').replace(/\n```$/, '');
        if (retryJson.startsWith('```')) retryJson = retryJson.replace(/^```\n/, '').replace(/\n```$/, '');
        
        configObj = JSON.parse(retryJson);
        WorkflowConfigLinter.validateThrows(configObj);
      } catch (retryError) {
        throw new ValidationError('LLM failed to generate a valid workflow after retry', retryError.details || [retryError.message]);
      }
    }

    return configObj;
  }

  /**
   * Returns a list of linter issues without throwing.
   */
  lintWorkflow(config) {
    return WorkflowConfigLinter.lint(config);
  }
}

module.exports = new AiWorkflowGeneratorService();
