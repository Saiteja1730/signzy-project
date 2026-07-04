const { ValidationError } = require('../utils/ApiError');

/**
 * Validates req.body against the `validation` block of a workflow config.
 * Deliberately generic -- it has no idea what "PAN" or "Aadhaar" is. It only
 * understands a small rule vocabulary: type, required, pattern, min, max, enum.
 *
 * validation shape:
 * {
 *   "pan":  { "type": "string", "required": true, "pattern": "^[A-Z]{5}[0-9]{4}[A-Z]$" },
 *   "age":  { "type": "number", "required": false, "min": 18 }
 * }
 */
class RequestValidator {
  validate(body = {}, rules = {}) {
    const errors = [];

    for (const [field, rule] of Object.entries(rules)) {
      const value = body[field];
      const present = value !== undefined && value !== null && value !== '';

      if (rule.required && !present) {
        errors.push(`Field '${field}' is required`);
        continue;
      }
      if (!present) continue; // optional and absent -- nothing further to check

      if (rule.type && !this._matchesType(value, rule.type)) {
        errors.push(`Field '${field}' must be of type '${rule.type}'`);
        continue;
      }
      if (rule.pattern && typeof value === 'string' && !new RegExp(rule.pattern).test(value)) {
        errors.push(`Field '${field}' does not match required pattern`);
      }
      if (rule.enum && !rule.enum.includes(value)) {
        errors.push(`Field '${field}' must be one of: ${rule.enum.join(', ')}`);
      }
      if (typeof rule.min === 'number' && typeof value === 'number' && value < rule.min) {
        errors.push(`Field '${field}' must be >= ${rule.min}`);
      }
      if (typeof rule.max === 'number' && typeof value === 'number' && value > rule.max) {
        errors.push(`Field '${field}' must be <= ${rule.max}`);
      }
    }

    if (errors.length) {
      throw new ValidationError('Request validation failed', errors);
    }
  }

  _matchesType(value, type) {
    switch (type) {
      case 'string':
        return typeof value === 'string';
      case 'number':
        return typeof value === 'number';
      case 'boolean':
        return typeof value === 'boolean';
      case 'array':
        return Array.isArray(value);
      case 'object':
        return typeof value === 'object' && !Array.isArray(value) && value !== null;
      default:
        return true;
    }
  }
}

module.exports = new RequestValidator();
