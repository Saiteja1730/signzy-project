const VendorConfig = require('../models/VendorConfig.model');

class VendorRepository {
  async findByName(name) {
    return VendorConfig.findOne({ name }).lean();
  }

  async findAll() {
    return VendorConfig.find().lean();
  }

  async create(data) {
    const doc = await VendorConfig.create(data);
    return doc.toObject();
  }

  async upsertByName(name, data) {
    return VendorConfig.findOneAndUpdate({ name }, { $set: data }, { new: true, upsert: true, runValidators: true }).lean();
  }

  async delete(name) {
    return VendorConfig.findOneAndDelete({ name }).lean();
  }
}

module.exports = new VendorRepository();
