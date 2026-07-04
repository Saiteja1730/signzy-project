const Transformer = require('../../../src/transformers/Transformer');

describe('Transformer', () => {
  const context = {
    request: { body: { pan: 'ABC12', amount: 500 } },
    response: { body: { status: 'SUCCESS' } },
    steps: {
      step1: { isValid: true, data: { name: 'John' } }
    }
  };

  it('should transform strings with exact match templates preserving types', () => {
    expect(Transformer.transform('{{steps.step1.isValid}}', context)).toBe(true);
    expect(Transformer.transform('{{request.body.amount}}', context)).toBe(500);
    expect(Transformer.transform('{{response.body.status}}', context)).toBe('SUCCESS');
  });

  it('should transform inline strings', () => {
    expect(Transformer.transform('PAN is {{request.body.pan}}', context)).toBe('PAN is ABC12');
    expect(Transformer.transform('Name is {{steps.step1.data.name}}, status is {{response.body.status}}', context))
      .toBe('Name is John, status is SUCCESS');
  });

  it('should transform arrays and nested objects', () => {
    const template = {
      user: '{{steps.step1.data.name}}',
      details: {
        pan: '{{request.body.pan}}',
        valid: '{{steps.step1.isValid}}',
        tags: ['status: {{response.body.status}}', 'amount: {{request.body.amount}}']
      }
    };

    const expected = {
      user: 'John',
      details: {
        pan: 'ABC12',
        valid: true,
        tags: ['status: SUCCESS', 'amount: 500']
      }
    };

    expect(Transformer.transform(template, context)).toEqual(expected);
  });

  it('should return undefined or empty string for missing paths', () => {
    expect(Transformer.transform('{{missing.path}}', context)).toBeUndefined();
    expect(Transformer.transform('Hello {{missing.path}}', context)).toBe('Hello ');
  });

  it('should return the original value for unsupported types', () => {
    expect(Transformer.transform(null, context)).toBeNull();
    expect(Transformer.transform(123, context)).toBe(123);
    expect(Transformer.transform(true, context)).toBe(true);
  });
});
