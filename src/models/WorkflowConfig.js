const mongoose = require('mongoose');

const workflowConfigSchema = new mongoose.Schema({
  name: { type: String, required: true },
  endpoint: { type: String, required: true, unique: true, index: true },
  method: { type: String, required: true },
  version: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  validation: { type: Object, default: {} },
  steps: { type: [Object], default: [] },
  response: { type: Object, default: {} }
}, {
  timestamps: true
});

module.exports = mongoose.model('WorkflowConfig', workflowConfigSchema);
