const express = require('express');
const adminController = require('../controllers/AdminController');
const authMiddleware = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/workflows', adminController.listWorkflows);
router.post('/workflows/generate', adminController.generateWorkflow);
router.post('/workflows/validate', adminController.validateWorkflowLogic);
router.get('/workflows/:id', adminController.getWorkflow);
router.post('/workflows', adminController.createWorkflow);
router.put('/workflows/:id', adminController.updateWorkflow);
router.delete('/workflows/:id', adminController.deleteWorkflow);

// New AI Enhancement Routes
router.post('/workflows/suggestions', adminController.suggestImprovements);
router.post('/workflows/explain', adminController.explainWorkflow);
router.post('/workflows/generate-tests', adminController.generateTestCases);

router.get('/logs/:requestId', adminController.getExecutionLog);

router.get('/vendors', adminController.listVendors);
router.post('/vendors', adminController.createVendor);
router.put('/vendors/:name', adminController.upsertVendor);
router.delete('/vendors/:name', adminController.deleteVendor);

module.exports = router;
