const mongoose = require('mongoose');

const { Schema } = mongoose;

const StepLogSchema = new Schema(
  {
    stepName: { type: String, required: true },
    type: { type: String, required: true },
    status: { type: String, enum: ['SUCCESS', 'FAILED', 'SKIPPED'], required: true },
    startedAt: { type: Date, required: true },
    durationMs: { type: Number, required: true },
    error: { type: String, default: null },
  },
  { _id: false },
);

const ExecutionLogSchema = new Schema(
  {
    requestId: { type: String, required: true, index: true },
    workflowId: { type: Schema.Types.ObjectId, ref: 'WorkflowConfig', required: true },
    endpoint: { type: String, required: true },
    overallStatus: { type: String, enum: ['SUCCESS', 'FAILED', 'PARTIAL'], required: true },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date, required: true },
    durationMs: { type: Number, required: true },
    steps: { type: [StepLogSchema], default: [] },
  },
  { timestamps: true },
);

module.exports = mongoose.model('ExecutionLog', ExecutionLogSchema);
