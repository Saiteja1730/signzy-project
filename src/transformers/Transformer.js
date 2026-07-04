class Transformer {
  /**
   * Recursively resolves templates like "{{request.body.pan}}" against the context.
   * Can handle deeply nested objects, arrays, and strings.
   */
  transform(templateObj, context) {
    if (templateObj === null || templateObj === undefined) return templateObj;
    
    if (typeof templateObj === 'string') {
      return this.resolveString(templateObj, context);
    }
    if (Array.isArray(templateObj)) {
      return templateObj.map(item => this.transform(item, context));
    }
    if (typeof templateObj === 'object') {
      const result = {};
      for (const [key, value] of Object.entries(templateObj)) {
        result[key] = this.transform(value, context);
      }
      return result;
    }
    return templateObj;
  }

  resolveString(str, context) {
    // Exact match: {{some.path}} -> preserves type (e.g. returns boolean/number)
    const exactMatchRegex = /^{{([\w.]+)}}$/;
    const match = str.match(exactMatchRegex);
    if (match) {
      return this.resolvePath(match[1], context);
    }
    
    // Inline match: "Hello {{name}}" -> always returns a string
    return str.replace(/{{([\w.]+)}}/g, (fullMatch, path) => {
      const val = this.resolvePath(path, context);
      return val !== undefined && val !== null ? val : '';
    });
  }

  resolvePath(path, obj) {
    return path.split('.').reduce((acc, part) => acc && acc[part] !== undefined ? acc[part] : undefined, obj);
  }
}

module.exports = new Transformer();
