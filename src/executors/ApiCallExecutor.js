const StepExecutor = require('./StepExecutor');
const HttpClient = require('../utils/HttpClient');
const templateTransformer = require('../transformers/TemplateTransformer');
const vendorRepository = require('../repositories/VendorRepository');
const { withRetry } = require('./RetryPolicy');
const { ConfigurationError } = require('../utils/ApiError');

class ApiCallExecutor extends StepExecutor {
  async execute(context, stepConfig, logger) {
    const vendorConfig = await vendorRepository.findByName(stepConfig.vendor);
    if (!vendorConfig) {
      throw new ConfigurationError(`Step '${stepConfig.name}' references unknown vendor '${stepConfig.vendor}'`);
    }

    const httpClient = new HttpClient(vendorConfig, logger);
    const scope = context.toTemplateScope();

    const mappedRequestBody = templateTransformer.resolve(stepConfig.requestMapping || {}, scope);

    const retryOptions = {
      maxAttempts: stepConfig.retry?.maxAttempts ?? vendorConfig.retry?.maxAttempts ?? 1,
      backoffMs: stepConfig.retry?.backoffMs ?? vendorConfig.retry?.backoffMs ?? 300,
      retryOn: vendorConfig.retry?.retryOn,
    };

    const vendorResponse = await withRetry(
      () => httpClient.call(stepConfig.path, stepConfig.method || 'POST', mappedRequestBody),
      retryOptions,
      logger,
    );

    // Expose the raw vendor response under {{response.body.X}} for this step's
    // own responseMapping, then fold it into `steps.<name>` for later steps.
    context.response = vendorResponse;
    const mappedResult = templateTransformer.resolve(stepConfig.responseMapping || {}, {
      ...scope,
      response: vendorResponse,
    });

    context.setStepResult(stepConfig.name, mappedResult);
    return context;
  }
}

module.exports = new ApiCallExecutor();
