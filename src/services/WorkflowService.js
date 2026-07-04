const workflowRepository = require('../repositories/WorkflowRepository');
const executionLogService = require('./ExecutionLogService');
const requestValidator = require('../validators/RequestValidator');
const templateTransformer = require('../transformers/TemplateTransformer');
const engine = require('../engine/WorkflowEngine');
const ExecutionContext = require('../engine/ExecutionContext');
const { NotFoundError } = require('../utils/ApiError');
const baseLogger = require('../utils/logger');

/**
 * No HTTP objects (req/res) cross into this layer's public method signature
 * beyond the plain data it needs -- keeps this framework-agnostic and unit
 * testable without spinning up Express.
 */
class WorkflowService {
  async execute({ requestId, endpoint, method, version, body, headers, params, query }) {
    const logger = baseLogger.forRequest(requestId);

    const workflow = await workflowRepository.findActiveByRoute(endpoint, method, version);
    if (!workflow) {
      throw new NotFoundError(`No active workflow configured for ${method} ${endpoint} (version ${version})`);
    }

    requestValidator.validate(body, workflow.validation);

    const context = new ExecutionContext({
      requestId,
      workflowId: workflow._id,
      endpoint,
      request: { body, headers, params, query },
    });

    try {
      await engine.run(workflow.steps, context, logger);

      const finalResponse = context.shortCircuited
        ? context.returnValue
        : templateTransformer.resolve(workflow.response, context.toTemplateScope());

      await executionLogService.persist(context, workflow, 'SUCCESS');

      return { requestId, data: finalResponse };
    } catch (err) {
      await executionLogService.persist(context, workflow, 'FAILED');
      throw err;
    }
  }
}

module.exports = new WorkflowService();
