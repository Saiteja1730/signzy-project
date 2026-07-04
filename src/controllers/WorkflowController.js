const workflowService = require('../services/WorkflowService');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Thin by design: extract request data, delegate to the service, shape the
 * HTTP response. No validation, mapping, or orchestration logic lives here.
 */
exports.execute = asyncHandler(async (req, res) => {
  const version = req.headers['x-api-version'] || 'v1';

  const result = await workflowService.execute({
    requestId: req.requestId,
    endpoint: req.path,
    method: req.method,
    version,
    body: req.body,
    headers: req.headers,
    params: req.params,
    query: req.query,
  });

  res.status(200).json({
    success: true,
    requestId: result.requestId,
    data: result.data,
    error: null,
  });
});
