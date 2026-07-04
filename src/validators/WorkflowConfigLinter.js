const Ajv = require('ajv');
const { ValidationError } = require('../utils/ApiError');

const ajv = new Ajv({ allErrors: true });

const workflowSchema = {
  type: 'object',
  required: ['name', 'endpoint', 'method', 'version', 'isActive', 'steps', 'response'],
  properties: {
    name: { type: 'string' },
    endpoint: { type: 'string' },
    method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'DELETE'] },
    version: { type: 'string' },
    isActive: { type: 'boolean' },
    validation: {
      type: 'object',
      patternProperties: {
        '^.*$': {
          type: 'object',
          properties: {
            type: { type: 'string' },
            required: { type: 'boolean' },
            pattern: { type: 'string' }
          }
        }
      }
    },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        required: ['name', 'type'],
        properties: {
          name: { type: 'string' },
          type: { type: 'string', enum: ['API_CALL', 'CONDITION', 'TRANSFORM', 'MERGE', 'RETURN', 'LOG', 'WAIT'] }
        },
        additionalProperties: true
      }
    },
    response: { type: 'object' }
  },
  additionalProperties: true
};

const validateAjv = ajv.compile(workflowSchema);

class WorkflowConfigLinter {
  /**
   * Validates config using AJV schema and returns list of { level, message, path }
   */
  lint(config) {
    const issues = [];
    
    if (!config || typeof config !== 'object') {
      issues.push({ level: 'error', message: 'Config must be an object', path: '' });
      return issues;
    }

    const isValid = validateAjv(config);
    if (!isValid) {
      validateAjv.errors.forEach(err => {
        issues.push({
          level: 'error',
          message: err.message,
          path: err.instancePath
        });
      });
    }

    // Referential checks
    if (config.steps && Array.isArray(config.steps)) {
      const availableSteps = new Set();
      
      const checkNestedSteps = (steps, pathPrefix) => {
        steps.forEach((step, index) => {
          if (!step || typeof step !== 'object') return;
          const currentPath = `${pathPrefix}[${index}]`;
          const stepName = step.name;

          if (step.type === 'MERGE' && step.sources) {
            step.sources.forEach((source) => {
              if (!availableSteps.has(source)) {
                issues.push({ level: 'error', message: `MERGE step '${stepName}' references unknown step '${source}'`, path: currentPath });
              }
            });
          }

          if (step.type === 'CONDITION') {
            if (step.condition) {
              const matches = step.condition.match(/steps\.([\w-]+)/g);
              if (matches) {
                matches.forEach(match => {
                  const referencedStep = match.split('.')[1];
                  if (!availableSteps.has(referencedStep) && referencedStep !== 'prev') {
                    issues.push({ level: 'error', message: `CONDITION step '${stepName}' references unknown step '${referencedStep}'`, path: currentPath });
                  }
                });
              }
            }
            availableSteps.add(stepName);
            if (step.then) checkNestedSteps(step.then, `${currentPath}.then`);
            if (step.else) checkNestedSteps(step.else, `${currentPath}.else`);
          } else if (stepName) {
            availableSteps.add(stepName);
          }
        });
      };

      checkNestedSteps(config.steps, 'steps');

      // Check response block
      if (config.response && typeof config.response === 'object') {
        const responseStr = JSON.stringify(config.response);
        const matches = responseStr.match(/{{steps\.([\w-]+)\./g);
        if (matches) {
          matches.forEach(match => {
            const referencedStep = match.split('.')[1];
            if (!availableSteps.has(referencedStep)) {
              issues.push({ level: 'error', message: `Response block references unknown step '${referencedStep}'`, path: 'response' });
            }
          });
        }
      }
    }

    return issues;
  }

  /**
   * Throws ValidationError if any 'error' level issues exist.
   */
  validateThrows(config) {
    const issues = this.lint(config);
    const errors = issues.filter(i => i.level === 'error').map(i => `${i.path}: ${i.message}`);
    if (errors.length > 0) {
      throw new ValidationError('Generated workflow configuration is invalid', errors);
    }
  }
}

module.exports = new WorkflowConfigLinter();
