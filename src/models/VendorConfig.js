const mongoose = require('mongoose');

const vendorConfigSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, index: true },
  baseUrl: { type: String, required: true },
  authType: { type: String, required: true, enum: ['none', 'apiKey', 'bearer', 'basic'], default: 'none' },
  authConfig: { type: Object, default: {} },
  defaultHeaders: { type: Object, default: {} },
  timeoutMs: { type: Number, default: 5000 },
  retry: {
    maxAttempts: { type: Number, default: 0 },
    backoffMs: { type: Number, default: 0 },
    retryOn: { type: [Number], default: [] }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('VendorConfig', vendorConfigSchema);
