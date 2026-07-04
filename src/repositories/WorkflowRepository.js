const WorkflowConfig = require('../models/WorkflowConfig.model');

/**
 * Services depend on this interface, never on the Mongoose model directly.
 * Swapping MongoDB for another store later means rewriting this file only.
 */
class WorkflowRepository {
  async findActiveByRoute(endpoint, method, version = 'v1') {
    return WorkflowConfig.findOne({ endpoint, method: method.toUpperCase(), version, isActive: true }).lean();
  }

  async findById(id) {
    return WorkflowConfig.findById(id).lean();
  }

  async findAll(filter = {}) {
    return WorkflowConfig.find(filter).lean();
  }

  async create(data) {
    const doc = await WorkflowConfig.create(data);
    return doc.toObject();
  }

  async update(id, data) {
    return WorkflowConfig.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
  }

  async delete(id) {
    return WorkflowConfig.findByIdAndDelete(id).lean();
  }

  async upsertByRoute(endpoint, method, version, data) {
    return WorkflowConfig.findOneAndUpdate(
      { endpoint, method: method.toUpperCase(), version },
      { $set: data },
      { new: true, upsert: true, runValidators: true },
    ).lean();
  }
}

module.exports = new WorkflowRepository();
