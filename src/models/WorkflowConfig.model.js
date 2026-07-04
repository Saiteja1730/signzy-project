const mongoose = require('mongoose');

const { Schema } = mongoose;

/**
 * A "step" is intentionally schema-loose (Mixed) beyond the fields common to
 * every step type. Step-specific fields (vendor, requestMapping, condition,
 * sources, etc.) vary by `type` and are validated by the engine/executors at
 * execution time, not by Mongoose at write time. This is what lets new step
 * types be added without a schema migration.
 */
const StepSchema = new Schema(
  {
    name: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: ['API_CALL', 'CONDITION', 'TRANSFORM', 'MERGE', 'RETURN', 'LOG', 'WAIT'],
    },
  },
  { strict: false, _id: false },
);

const WorkflowConfigSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    endpoint: { type: String, required: true, trim: true },
    method: {
      type: String,
      required: true,
      uppercase: true,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    },
    version: { type: String, default: 'v1' },
    isActive: { type: Boolean, default: true },
    validation: { type: Schema.Types.Mixed, default: {} },
    steps: { type: [StepSchema], default: [] },
    response: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

// A given endpoint+method+version must resolve to exactly one active workflow.
WorkflowConfigSchema.index({ endpoint: 1, method: 1, version: 1 }, { unique: true });

module.exports = mongoose.model('WorkflowConfig', WorkflowConfigSchema);
