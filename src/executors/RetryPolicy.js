/**
 * A decorator, not a mixin into ApiCallExecutor -- retry logic stays testable
 * independently of HTTP-calling logic, and can wrap anything, not just vendor calls.
 *
 * @param {Function} fn - async function to run
 * @param {Object} options - { maxAttempts, backoffMs, retryOn, isRetryable }
 */
async function withRetry(fn, options = {}, logger) {
  const maxAttempts = options.maxAttempts || 1;
  const backoffMs = options.backoffMs || 300;
  const retryOn = options.retryOn || [502, 503, 504];

  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = err.details?.status;
      const retryable = status ? retryOn.includes(status) : true;

      if (attempt >= maxAttempts || !retryable) {
        throw err;
      }

      const delay = backoffMs * attempt; // simple linear backoff
      logger?.warn('retrying after failure', { attempt, maxAttempts, delay, error: err.message });
      await new Promise((resolve) => {
        setTimeout(resolve, delay);
      });
    }
  }
  throw lastError;
}

module.exports = { withRetry };
