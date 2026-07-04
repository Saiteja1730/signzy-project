/**
 * The object threaded through every step of a workflow run. Executors read
 * from `steps.*` (prior step outputs) and write their own result back under
 * `steps[stepName]`. This is what lets a CONDITION step reference
 * `steps.callVendorA.isValid`, and a MERGE step pull from multiple named steps.
 */
class ExecutionContext {
  constructor({ requestId, workflowId, endpoint, request }) {
    this.requestId = requestId;
    this.workflowId = workflowId;
    this.endpoint = endpoint;
    this.request = request; // { body, headers, params, query }
    this.response = {}; // last vendor response body, exposed for {{response.body.X}} templates
    this.steps = {}; // stepName -> that step's resolved output
    this.stepLogs = []; // one entry per executed step, for ExecutionLog persistence
    this.startedAt = new Date();
    this.shortCircuited = false; // set true by a RETURN step
    this.returnValue = null;
  }

  setStepResult(stepName, result) {
    this.steps[stepName] = result;
  }

  recordStepLog({ stepName, type, status, startedAt, error = null }) {
    this.stepLogs.push({
      stepName,
      type,
      status,
      startedAt,
      durationMs: Date.now() - startedAt.getTime(),
      error,
    });
  }

  /** Exposes the flat namespaces the TemplateTransformer/expression evaluator resolve against. */
  toTemplateScope() {
    return {
      request: this.request,
      response: this.response,
      steps: this.steps,
    };
  }
}

module.exports = ExecutionContext;
