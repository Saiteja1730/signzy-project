const { resolvePath } = require('../utils/expressionEvaluator');

const PLACEHOLDER_REGEX = /{{\s*([\w.$]+)\s*}}/g;

/**
 * One small templating grammar, reused everywhere field mapping is needed:
 *   requestMapping   (client fields  -> vendor payload)
 *   responseMapping  (vendor payload -> step output)
 *   the final `response` block       (steps.* -> client response)
 *
 * Supported placeholders: {{request.body.X}}, {{response.body.X}}, {{steps.name.field}}
 *
 * `mapping` is a plain object (possibly nested) whose leaf string values may
 * contain a placeholder. Non-string leaves and leaves without a placeholder
 * pass through unchanged.
 */
class TemplateTransformer {
  /**
   * @param {Object} mapping - e.g. { pan_number: "{{request.body.pan}}", nested: { a: "{{steps.x.y}}" } }
   * @param {Object} scope - object exposing `request`, `response`, `steps` namespaces
   */
  resolve(mapping, scope) {
    if (mapping === null || mapping === undefined) return mapping;

    if (typeof mapping === 'string') {
      return this._resolveString(mapping, scope);
    }

    if (Array.isArray(mapping)) {
      return mapping.map((item) => this.resolve(item, scope));
    }

    if (typeof mapping === 'object') {
      const result = {};
      for (const [key, value] of Object.entries(mapping)) {
        result[key] = this.resolve(value, scope);
      }
      return result;
    }

    // numbers, booleans pass through untouched
    return mapping;
  }

  _resolveString(str, scope) {
    // If the ENTIRE string is a single placeholder, return the resolved
    // value with its original type preserved (e.g. a boolean or object),
    // instead of coercing it to a string.
    const fullMatch = str.match(/^{{\s*([\w.$]+)\s*}}$/);
    if (fullMatch) {
      return resolvePath(fullMatch[1], scope);
    }

    // Otherwise treat it as a string template with possibly multiple
    // placeholders embedded, e.g. "Hello {{request.body.name}}!"
    return str.replace(PLACEHOLDER_REGEX, (_, path) => {
      const value = resolvePath(path, scope);
      return value === undefined || value === null ? '' : String(value);
    });
  }
}

module.exports = new TemplateTransformer();
