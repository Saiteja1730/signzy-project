const axios = require('axios');
const { VendorError } = require('./ApiError');

/**
 * Thin wrapper around Axios. This is the ONLY place in the codebase that
 * knows how to talk HTTP to a vendor. If we ever swapped Axios for
 * node-fetch, only this file changes.
 *
 * Auth is applied generically based on VendorConfig.authType, so adding a
 * new vendor with a different auth scheme never requires new code -- only
 * a new authType branch here (rare), or more commonly just new config data.
 */
class HttpClient {
  /**
   * @param {Object} vendorConfig - VendorConfig document (baseUrl, authType, authConfig, timeoutMs, defaultHeaders)
   * @param {Object} logger - request-scoped logger
   */
  constructor(vendorConfig, logger) {
    this.vendorConfig = vendorConfig;
    this.logger = logger;
  }

  _buildHeaders() {
    const headers = { 'Content-Type': 'application/json', ...(this.vendorConfig.defaultHeaders || {}) };
    const { authType, authConfig } = this.vendorConfig;

    if (authType === 'apiKey' && authConfig?.headerName) {
      headers[authConfig.headerName] = process.env[authConfig.tokenEnvKey] || authConfig.staticValue || '';
    }
    if (authType === 'bearer') {
      const token = process.env[authConfig?.tokenEnvKey] || authConfig?.staticValue || '';
      headers.Authorization = `Bearer ${token}`;
    }
    if (authType === 'basic') {
      const user = process.env[authConfig?.userEnvKey] || '';
      const pass = process.env[authConfig?.passEnvKey] || '';
      headers.Authorization = `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
    }
    return headers;
  }

  /**
   * @param {string} path - vendor-relative path, e.g. "/pan/verify"
   * @param {string} method - HTTP method
   * @param {Object} body - request payload (already mapped by the transformer)
   */
  async call(path, method = 'POST', body = {}) {
    const url = `${this.vendorConfig.baseUrl}${path}`;
    const timeout = this.vendorConfig.timeoutMs || 5000;

    try {
      this.logger.info('vendor call started', { vendor: this.vendorConfig.name, url, method });
      const response = await axios({
        url,
        method,
        data: method === 'GET' ? undefined : body,
        params: method === 'GET' ? body : undefined,
        headers: this._buildHeaders(),
        timeout,
      });
      this.logger.info('vendor call succeeded', { vendor: this.vendorConfig.name, status: response.status });
      return { status: response.status, body: response.data };
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;
      this.logger.error('vendor call failed', { vendor: this.vendorConfig.name, status, error: err.message });
      // Preserve the vendor's status/body so callers (retry policy, executor)
      // can decide whether the failure is retryable.
      throw new VendorError(`Vendor '${this.vendorConfig.name}' call failed: ${err.message}`, {
        status,
        body: data,
      });
    }
  }
}

module.exports = HttpClient;
