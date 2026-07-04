/**
 * Base application error. Carries an HTTP status code and a machine-readable
 * `code` so the centralized error handler can translate it consistently,
 * and so executors can distinguish error types without string-matching messages.
 */
class ApiError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends ApiError {
  constructor(message, details = null) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

class NotFoundError extends ApiError {
  constructor(message, details = null) {
    super(message, 404, 'NOT_FOUND', details);
  }
}

class VendorError extends ApiError {
  constructor(message, details = null) {
    super(message, 502, 'VENDOR_ERROR', details);
  }
}

class ConfigurationError extends ApiError {
  constructor(message, details = null) {
    super(message, 500, 'CONFIGURATION_ERROR', details);
  }
}

class AuthError extends ApiError {
  constructor(message, details = null) {
    super(message, 401, 'AUTH_ERROR', details);
  }
}

module.exports = {
  ApiError,
  ValidationError,
  NotFoundError,
  VendorError,
  ConfigurationError,
  AuthError,
};
