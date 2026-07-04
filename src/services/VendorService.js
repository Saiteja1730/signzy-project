const vendorRepository = require('../repositories/VendorRepository');
const { NotFoundError } = require('../utils/ApiError');

class VendorService {
  async list() {
    return vendorRepository.findAll();
  }

  async getByName(name) {
    const vendor = await vendorRepository.findByName(name);
    if (!vendor) throw new NotFoundError(`Vendor '${name}' not found`);
    return vendor;
  }

  async create(vendorData) {
    return vendorRepository.create(vendorData);
  }

  async upsert(name, vendorData) {
    return vendorRepository.upsertByName(name, vendorData);
  }

  async delete(name) {
    const deleted = await vendorRepository.delete(name);
    if (!deleted) throw new NotFoundError(`Vendor '${name}' not found`);
    return deleted;
  }
}

module.exports = new VendorService();
