const { ValidationError } = require('../utils/ApiError');

class WorkflowSchemaValidator {
  /**
   * Validates if the generated WorkflowConfig JSON matches the expected schema.
   */
  validate(config) {
    const errors = [];

    if (!config || typeof config !== 'object') {
      throw new ValidationError('Config must be an object', ['Config is null or not an object']);
    }

    const requiredFields = ['name', 'endpoint', 'method', 'version', 'isActive', 'steps', 'response'];
    for (const field of requiredFields) {
      if (!(field in config)) {
        errors.push(`Missing required root field: '${field}'`);
      }
    }

    if (config.steps && !Array.isArray(config.steps)) {
      errors.push("'steps' must be an array");
    } else if (config.steps) {
      config.steps.forEach((step, index) => {
        if (!step.name || !step.type) {
          errors.push(`Step at index ${index} must have 'name' and 'type'`);
        }
      });
    }

    if (errors.length > 0) {
      throw new ValidationError('Generated workflow configuration is invalid according to schema', errors);
    }
  }

  /**
   * Validates a workflow config for dead or invalid steps.
   * e.g., MERGE referencing unknown steps, CONDITION referencing unknown steps.
   */
  validateLogic(config) {
    const errors = [];
    if (!config.steps || !Array.isArray(config.steps)) return errors;

    const availableSteps = new Set();
    const checkNestedSteps = (steps) => {
      for (const step of steps) {
        if (!step.name) continue;
        
        if (step.type === 'MERGE') {
          if (step.sources) {
            for (const source of step.sources) {
              if (!availableSteps.has(source)) {
                errors.push(`MERGE step '${step.name}' references unknown or future step '${source}'`);
              }
            }
          }
        }
        
        if (step.type === 'CONDITION') {
          if (step.condition) {
            // Very naive check for "steps.<stepName>"
            const matches = step.condition.match(/steps\.([\w-]+)/g);
            if (matches) {
              for (const match of matches) {
                const referencedStep = match.split('.')[1];
                if (!availableSteps.has(referencedStep) && referencedStep !== 'prev') {
                  errors.push(`CONDITION step '${step.name}' references unknown or future step '${referencedStep}'`);
                }
              }
            }
          }
          availableSteps.add(step.name);
          if (step.then) checkNestedSteps(step.then);
          if (step.else) checkNestedSteps(step.else);
        } else {
          availableSteps.add(step.name);
        }
      }
    };

    checkNestedSteps(config.steps);

    // Also check response block references
    if (config.response && typeof config.response === 'object') {
      const responseStr = JSON.stringify(config.response);
      const matches = responseStr.match(/{{steps\.([\w-]+)\./g);
      if (matches) {
        for (const match of matches) {
          const referencedStep = match.split('.')[1];
          if (!availableSteps.has(referencedStep)) {
            errors.push(`Response block references unknown step '${referencedStep}'`);
          }
        }
      }
    }

    return errors;
  }
}

module.exports = new WorkflowSchemaValidator();
