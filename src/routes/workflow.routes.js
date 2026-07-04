const express = require('express');
const workflowController = require('../controllers/WorkflowController');

const router = express.Router();

/**
 * Deliberately a single catch-all, not one Express route per business
 * workflow. WorkflowController.execute resolves the matching WorkflowConfig
 * from MongoDB at request time based on (path, method, version) -- adding a
 * new client-facing endpoint never touches this file.
 *
 * Mounted LAST in app.js, after /auth and /admin, so those reserved
 * prefixes take precedence over any dynamically configured endpoint.
 */
router.all('*', workflowController.execute);

module.exports = router;
