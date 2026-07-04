const { evaluateCondition } = require('../../../src/utils/ExpressionEvaluator');

describe('expressionEvaluator', () => {
  it('should evaluate boolean equality correctly', () => {
    const context = { steps: { callVendorA: { isValid: true } } };
    expect(evaluateCondition('steps.callVendorA.isValid === true', context)).toBe(true);
    expect(evaluateCondition('steps.callVendorA.isValid === false', context)).toBe(false);
  });

  it('should evaluate string equality correctly', () => {
    const context = { steps: { checkStatus: { status: 'SUCCESS' } } };
    expect(evaluateCondition("steps.checkStatus.status === 'SUCCESS'", context)).toBe(true);
    expect(evaluateCondition('steps.checkStatus.status === "SUCCESS"', context)).toBe(true);
    expect(evaluateCondition("steps.checkStatus.status === 'FAIL'", context)).toBe(false);
  });

  it('should evaluate number equality correctly', () => {
    const context = { response: { body: { count: 5 } } };
    expect(evaluateCondition('response.body.count === 5', context)).toBe(true);
    expect(evaluateCondition('response.body.count === 10', context)).toBe(false);
  });

  it('should handle undefined paths safely', () => {
    const context = {};
    expect(evaluateCondition('steps.missing.value === true', context)).toBe(false);
  });

  it('should return false for invalid expressions', () => {
    const context = { val: 1 };
    expect(() => evaluateCondition('', context)).toThrow(/Condition expression must be a non-empty string/);
    expect(() => evaluateCondition(null, context)).toThrow(/Condition expression must be a non-empty string/);
  });
});
