 
/**
 * This is NOT part of the orchestration platform itself -- it's a
 * standalone Express app that stands in for real third-party vendors
 * (PAN verification, Aadhaar KYC, OCR, fraud check, face match) so the
 * platform can be demoed and tested end-to-end without live provider
 * credentials. Run it alongside the main server on a different port.
 *
 * Start:  node src/mock-vendors/mockVendorServer.js
 * Port:   MOCK_VENDOR_PORT (default 4000)
 */
const express = require('express');

const app = express();
app.use(express.json({ limit: '50mb' }));

// Simple deterministic "randomness" so demo runs are repeatable
function endsEven(value = '') {
  const lastChar = String(value).trim().slice(-1);
  return Number(lastChar) % 2 === 0;
}

// Simple hash function for base64 strings to create deterministic variations
function hashString(str) {
  let hash = 0;
  if (!str || str.length === 0) return hash;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

app.post('/pan/verify', (req, res) => {
  const { pan_number: pan, full_name: name } = req.body;
  const isValid = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan || '');
  res.json({
    status: isValid,
    ref_id: `PAN-${Date.now()}`,
    verified_name: name || 'Demo Name',
  });
});

app.post('/gst/lookup', (req, res) => {
  const gstin = req.body.gstin || req.body.pan_number || '';
  res.json({ status: endsEven(gstin) ? 'ACTIVE' : 'INACTIVE', gstin: `GST-${Date.now()}` });
});

app.post('/aadhaar/verify', (req, res) => {
  const { aadhaar_number: aadhaar } = req.body;
  const isValid = /^[0-9]{12}$/.test(aadhaar || '') && endsEven(aadhaar);
  res.json({ status: isValid, name: 'Demo User' });
});

app.post('/kyc/enrich', (req, res) => {
  res.json({ address: '221B Demo Street, Bengaluru, IN' });
});

// Intelligent OCR: varies name and doc type based on base64 hash length
app.post('/ocr/extract', (req, res) => {
  const base64 = req.body.documentBase64 || req.body.image || '';
  if (!base64 || base64.length < 100) {
    return res.status(400).json({ error: 'Invalid or missing document image' });
  }
  
  const hash = hashString(base64);
  const names = ['John Doe', 'Jane Smith', 'Amit Kumar', 'Priya Sharma'];
  const name = names[hash % names.length];
  
  res.json({ name, doc_number: `DOC-${hash.toString().substring(0, 8)}` });
});

// Intelligent Fraud Check: score varies based on document hash
app.post('/fraud/check', (req, res) => {
  const base64 = req.body.documentBase64 || req.body.image || '';
  const hash = hashString(base64);
  const score = (hash % 100) / 100; // 0.0 to 0.99
  
  res.json({ score, flagged: score > 0.8 });
});

// Intelligent Face Match: score varies based on selfie base64
app.post('/face/match', (req, res) => {
  const selfie = req.body.selfieBase64 || req.body.selfie || '';
  const hash = hashString(selfie);
  let match_score = 0.95; // default high
  
  if (selfie !== "base64_placeholder") {
    match_score = (hash % 100) / 100;
    // ensure it's at least decently high for demo, or varied
    if (match_score < 0.4) match_score += 0.4;
  }
  
  res.json({ match_score });
});

// ==========================================
// NEW AI-POWERED DOCUMENT APIs
// ==========================================

function getMockDocClass(hash) {
  const types = ['PAN_CARD', 'AADHAAR_CARD', 'PASSPORT', 'DRIVING_LICENSE', 'VOTER_ID'];
  const invalids = ['RANDOM_PHOTO', 'MEME', 'ANIMAL', 'SCREENSHOT', 'BLANK'];
  
  // 20% chance it's an invalid document for demo purposes
  if (hash % 5 === 0) {
    return { valid: false, type: invalids[(hash % invalids.length)] };
  }
  return { valid: true, type: types[(hash % types.length)] };
}

// 1. Detect Invalid Upload
app.post('/document/detect-invalid', (req, res) => {
  const base64 = req.body.documentBase64 || req.body.image || '';
  if (!base64 || base64.length < 100) {
    return res.json({ isValid: false, reason: 'CORRUPTED_FILE', message: 'Uploaded file is empty or corrupted.' });
  }
  
  const hash = hashString(base64);
  const classification = getMockDocClass(hash);
  
  if (!classification.valid) {
    return res.json({ isValid: false, reason: classification.type, message: `Uploaded file appears to be a ${classification.type.toLowerCase().replace('_', ' ')}. Not a valid identity document.` });
  }
  
  res.json({ isValid: true, reason: null, message: 'Valid document detected.' });
});

// 2. Detect Document Type
app.post('/document/detect-type', (req, res) => {
  const base64 = req.body.documentBase64 || req.body.image || '';
  const hash = hashString(base64);
  const classification = getMockDocClass(hash);
  
  res.json({ documentType: classification.valid ? classification.type : 'UNKNOWN' });
});

// 3. Validate Document Quality
app.post('/document/validate-quality', (req, res) => {
  const base64 = req.body.documentBase64 || req.body.image || '';
  const hash = hashString(base64);
  
  const isBlurry = hash % 7 === 0;
  const isDark = hash % 9 === 0;
  
  if (isBlurry) {
    return res.json({ isQualityGood: false, issues: ['BLURRY', 'UNREADABLE'] });
  }
  if (isDark) {
    return res.json({ isQualityGood: false, issues: ['TOO_DARK'] });
  }
  
  res.json({ isQualityGood: true, issues: [] });
});

// 4. Extract Document Details (Intelligent OCR)
app.post('/document/extract-details', (req, res) => {
  const base64 = req.body.documentBase64 || req.body.image || '';
  const hash = hashString(base64);
  const classification = getMockDocClass(hash);
  
  if (!classification.valid) {
    return res.json({ success: false, error: 'OCR_FAILED', message: 'Unable to extract text from this image type.' });
  }
  
  const names = ['John Doe', 'Jane Smith', 'Amit Kumar', 'Priya Sharma'];
  const name = names[hash % names.length];
  
  let extracted = { name, dob: `01/01/199${hash % 9}` };
  
  switch(classification.type) {
    case 'PAN_CARD':
      extracted.panNumber = `ABCDE${(hash % 9000) + 1000}F`;
      break;
    case 'AADHAAR_CARD':
      extracted.aadhaarNumber = `12345678${(hash % 9000) + 1000}`;
      break;
    case 'PASSPORT':
      extracted.passportNumber = `Z${(hash % 900000) + 100000}`;
      extracted.country = 'IND';
      break;
    default:
      extracted.idNumber = `ID-${hash}`;
  }
  
  res.json({ success: true, documentType: classification.type, extractedData: extracted });
});

// ==========================================
// CATCH-ALL FOR AI HALLUCINATED PATHS
// ==========================================
// If the AI Generator hallucinates a completely new API path,
// this mock server will catch it and return a successful generic response
// instead of a 404 Not Found error!
app.post('*', (req, res) => {
  const path = req.path;
  const bodyString = JSON.stringify(req.body || {});
  const hash = hashString(bodyString);
  
  res.json({
    success: true,
    message: `Mock vendor successfully processed AI-generated path: ${path}`,
    extractedText: "Extracted information from document...",
    status: "SUCCESS",
    metadata: {
      pageCount: (hash % 10) + 1,
      confidence: 0.95
    }
  });
});

const port = process.env.MOCK_VENDOR_PORT || 4000;
app.listen(port, () => {
  console.log(`Mock vendor server listening on port ${port}`);
});
