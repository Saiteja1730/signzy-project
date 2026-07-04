const workflowRepository = require('../repositories/WorkflowRepository');
const { NotFoundError } = require('../utils/ApiError');

/**
 * Deliberately separate from WorkflowService (execution). This service is
 * "define an API" -- the admin/config-authoring side. WorkflowService is
 * "run an API" -- the runtime side. Splitting them keeps each single-purpose,
 * and this is also the natural seam where an LLM-generated config (see
 * README AI extension point) would plug in: it only ever needs to call
 * `create`/`upsert` here with a generated JSON object.
 */
class WorkflowConfigService {
  async list(filter = {}) {
    return workflowRepository.findAll(filter);
  }

  async getById(id) {
    const workflow = await workflowRepository.findById(id);
    if (!workflow) throw new NotFoundError(`Workflow config '${id}' not found`);
    return workflow;
  }

  async create(configData) {
    return workflowRepository.create(configData);
  }

  async update(id, configData) {
    const updated = await workflowRepository.update(id, configData);
    if (!updated) throw new NotFoundError(`Workflow config '${id}' not found`);
    return updated;
  }

  async delete(id) {
    const deleted = await workflowRepository.delete(id);
    if (!deleted) throw new NotFoundError(`Workflow config '${id}' not found`);
    return deleted;
  }
}

module.exports = new WorkflowConfigService();
