 
require('dotenv').config();
const mongoose = require('mongoose');
const config = require('../config');
const VendorConfig = require('../models/VendorConfig.model');
const WorkflowConfig = require('../models/WorkflowConfig.model');

const MOCK_VENDOR_BASE_URL = process.env.MOCK_VENDOR_BASE_URL || 'http://localhost:4000';

const vendors = [
  { name: 'VendorA', baseUrl: MOCK_VENDOR_BASE_URL, authType: 'none', timeoutMs: 5000, retry: { maxAttempts: 3, backoffMs: 400, retryOn: [502, 503, 504] } },
  { name: 'VendorB', baseUrl: MOCK_VENDOR_BASE_URL, authType: 'none', timeoutMs: 5000, retry: { maxAttempts: 2, backoffMs: 300, retryOn: [502, 503, 504] } },
  { name: 'OcrVendor', baseUrl: MOCK_VENDOR_BASE_URL, authType: 'none', timeoutMs: 8000, retry: { maxAttempts: 2, backoffMs: 300, retryOn: [502, 503, 504] } },
  { name: 'FraudVendor', baseUrl: MOCK_VENDOR_BASE_URL, authType: 'none', timeoutMs: 8000, retry: { maxAttempts: 2, backoffMs: 300, retryOn: [502, 503, 504] } },
  { name: 'FaceMatchVendor', baseUrl: MOCK_VENDOR_BASE_URL, authType: 'none', timeoutMs: 8000, retry: { maxAttempts: 1, backoffMs: 300, retryOn: [502, 503, 504] } },
];

const workflowFiles = ['verify-pan.json', 'aadhaar-kyc.json', 'document-verification.json'];

async function seed() {
  await mongoose.connect(config.mongoUri);
  console.log('Connected to MongoDB for seeding:', config.mongoUri);

  for (const vendor of vendors) {
    await VendorConfig.findOneAndUpdate({ name: vendor.name }, { $set: vendor }, { upsert: true, new: true });
    console.log(`Upserted vendor: ${vendor.name}`);
  }

  for (const file of workflowFiles) {
    const workflowData = require(`./${file}`);
    await WorkflowConfig.findOneAndUpdate(
      { endpoint: workflowData.endpoint, method: workflowData.method, version: workflowData.version },
      { $set: workflowData },
      { upsert: true, new: true },
    );
    console.log(`Upserted workflow: ${workflowData.name} (${workflowData.method} ${workflowData.endpoint})`);
  }

  console.log('Seeding complete.');
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
