const ExecutionLog = require('../models/ExecutionLog.model');

class ExecutionLogRepository {
  async create(logData) {
    const doc = await ExecutionLog.create(logData);
    return doc.toObject();
  }

  async findByRequestId(requestId) {
    return ExecutionLog.findOne({ requestId }).lean();
  }

  async findByWorkflow(workflowId, limit = 50) {
    return ExecutionLog.find({ workflowId }).sort({ createdAt: -1 }).limit(limit).lean();
  }
}

module.exports = new ExecutionLogRepository();
