const workflowConfigService = require('../services/WorkflowConfigService');
const vendorService = require('../services/VendorService');
const aiWorkflowGeneratorService = require('../services/AiWorkflowGeneratorService');
const aiEnhancementService = require('../services/AiEnhancementService');
const executionLogRepo = require('../repositories/ExecutionLogRepository');
const asyncHandler = require('../utils/asyncHandler');

exports.getExecutionLog = asyncHandler(async (req, res) => {
  const log = await executionLogRepo.findByRequestId(req.params.requestId);
  if (!log) return res.status(404).json({ success: false, error: { message: 'Log not found' } });
  res.json({ success: true, data: log, error: null });
});

// --- Workflow config CRUD ---

exports.generateWorkflow = asyncHandler(async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) {
    return res.status(400).json({ success: false, error: { message: 'Prompt is required' } });
  }
  const config = await aiWorkflowGeneratorService.generateWorkflow(prompt);
  res.json({ success: true, data: config, error: null });
});

exports.suggestImprovements = asyncHandler(async (req, res) => {
  const suggestions = await aiEnhancementService.suggestImprovements(req.body);
  res.json({ success: true, data: suggestions, error: null });
});

exports.explainWorkflow = asyncHandler(async (req, res) => {
  const explanation = await aiEnhancementService.explainWorkflow(req.body);
  res.json({ success: true, data: explanation, error: null });
});

exports.generateTestCases = asyncHandler(async (req, res) => {
  const testCases = await aiEnhancementService.generateTestCases(req.body);
  res.json({ success: true, data: testCases, error: null });
});

exports.validateWorkflowLogic = asyncHandler(async (req, res) => {
  const { config } = req.body;
  if (!config) {
    return res.status(400).json({ success: false, error: { message: 'Config is required' } });
  }
  const issues = aiWorkflowGeneratorService.lintWorkflow(config);
  res.json({ success: true, data: { isValid: issues.length === 0, issues }, error: null });
});

exports.listWorkflows = asyncHandler(async (req, res) => {
  const workflows = await workflowConfigService.list();
  res.json({ success: true, data: workflows, error: null });
});

exports.getWorkflow = asyncHandler(async (req, res) => {
  const workflow = await workflowConfigService.getById(req.params.id);
  res.json({ success: true, data: workflow, error: null });
});

exports.createWorkflow = asyncHandler(async (req, res) => {
  const workflow = await workflowConfigService.create(req.body);
  res.status(201).json({ success: true, data: workflow, error: null });
});

exports.updateWorkflow = asyncHandler(async (req, res) => {
  const workflow = await workflowConfigService.update(req.params.id, req.body);
  res.json({ success: true, data: workflow, error: null });
});

exports.deleteWorkflow = asyncHandler(async (req, res) => {
  await workflowConfigService.delete(req.params.id);
  res.status(204).send();
});

// --- Vendor config CRUD ---

exports.listVendors = asyncHandler(async (req, res) => {
  const vendors = await vendorService.list();
  res.json({ success: true, data: vendors, error: null });
});

exports.createVendor = asyncHandler(async (req, res) => {
  const vendor = await vendorService.create(req.body);
  res.status(201).json({ success: true, data: vendor, error: null });
});

exports.upsertVendor = asyncHandler(async (req, res) => {
  const vendor = await vendorService.upsert(req.params.name, req.body);
  res.json({ success: true, data: vendor, error: null });
});

exports.deleteVendor = asyncHandler(async (req, res) => {
  await vendorService.delete(req.params.name);
  res.status(204).send();
});
