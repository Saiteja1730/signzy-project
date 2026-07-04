const RequestValidator = require('../../../src/validators/RequestValidator');
const { ValidationError } = require('../../../src/utils/ApiError');

describe('RequestValidator', () => {
  it('should throw if no validation config is provided', () => {
    expect(() => RequestValidator.validate({}, null)).toThrow();
  });

  it('should pass for a valid request', () => {
    const config = {
      pan: { type: 'string', required: true, pattern: '^[A-Z]{5}[0-9]{4}[A-Z]$' },
      name: { type: 'string', required: true }
    };
    const body = { pan: 'ABCDE1234F', name: 'John Doe' };

    expect(() => RequestValidator.validate(body, config)).not.toThrow();
  });

  it('should fail if required field is missing', () => {
    const config = { name: { required: true } };
    const body = {};

    expect(() => RequestValidator.validate(body, config)).toThrow(ValidationError);
    try {
      RequestValidator.validate(body, config);
    } catch (error) {
      expect(error.statusCode).toBe(400);
      expect(error.details).toContain("Field 'name' is required");
    }
  });

  it('should fail if type is incorrect', () => {
    const config = { age: { type: 'number' } };
    const body = { age: '25' };

    try {
      RequestValidator.validate(body, config);
    } catch (error) {
      expect(error.statusCode).toBe(400);
      expect(error.details).toContain("Field 'age' must be of type 'number'");
    }
  });

  it('should fail if string does not match pattern', () => {
    const config = { pan: { type: 'string', pattern: '^[A-Z]{5}[0-9]{4}[A-Z]$' } };
    const body = { pan: 'invalid-pan' };

    try {
      RequestValidator.validate(body, config);
    } catch (error) {
      expect(error.statusCode).toBe(400);
      expect(error.details).toContain("Field 'pan' does not match required pattern");
    }
  });
});
