const mongoose = require('mongoose');

const { Schema } = mongoose;

const VendorConfigSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    baseUrl: { type: String, required: true },
    authType: {
      type: String,
      enum: ['none', 'apiKey', 'bearer', 'basic'],
      default: 'none',
    },
    authConfig: { type: Schema.Types.Mixed, default: {} },
    defaultHeaders: { type: Schema.Types.Mixed, default: {} },
    timeoutMs: { type: Number, default: 5000 },
    retry: {
      maxAttempts: { type: Number, default: 1 },
      backoffMs: { type: Number, default: 300 },
      retryOn: { type: [Number], default: [502, 503, 504] },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('VendorConfig', VendorConfigSchema);
