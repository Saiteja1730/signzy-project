const mongoose = require('mongoose');

const stepLogSchema = new mongoose.Schema({
  stepName: { type: String, required: true },
  type: { type: String, required: true },
  status: { type: String, required: true, enum: ['SUCCESS', 'FAILED', 'SKIPPED'] },
  startedAt: { type: Date, required: true },
  durationMs: { type: Number, required: true },
  error: { type: String, default: null }
}, { _id: false });

const executionLogSchema = new mongoose.Schema({
  requestId: { type: String, required: true, index: true },
  workflowId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkflowConfig', required: true },
  endpoint: { type: String, required: true },
  overallStatus: { type: String, required: true, enum: ['SUCCESS', 'FAILED', 'PARTIAL'] },
  startedAt: { type: Date, required: true },
  finishedAt: { type: Date, required: true },
  durationMs: { type: Number, required: true },
  steps: { type: [stepLogSchema], default: [] }
}, {
  timestamps: true
});

module.exports = mongoose.model('ExecutionLog', executionLogSchema);
