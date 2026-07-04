const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const createApp = require('../../src/app');
const LlmClient = require('../../src/utils/LlmClient');
const WorkflowConfigLinter = require('../../src/validators/WorkflowConfigLinter');

jest.mock('../../src/utils/LlmClient');

describe('Admin API - AI Integration', () => {
  let mongoServer;
  let app;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    app = createApp();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('POST /admin/workflows/generate should return a valid config', async () => {
    const mockConfig = {
      name: 'generated-workflow',
      endpoint: '/generated',
      method: 'POST',
      version: 'v1',
      isActive: true,
      validation: {},
      steps: [{ name: 'testStep', type: 'LOG', message: 'test' }],
      response: {}
    };

    LlmClient.complete.mockResolvedValue(JSON.stringify(mockConfig));

    process.env.API_KEYS = 'test-key';
    const config = require('../../src/config');
    config.apiKeys = ['test-key']; // Force it in case it's already loaded

    const res = await request(app)
      .post('/admin/workflows/generate')
      .set('x-api-key', 'test-key')
      .send({ prompt: 'Create a log workflow' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('generated-workflow');
  });

  it('POST /admin/workflows/validate should validate a workflow config', async () => {
    process.env.API_KEYS = 'test-key';
    const config = require('../../src/config');
    config.apiKeys = ['test-key'];

    const validConfig = {
      name: 'generated-workflow',
      endpoint: '/generated',
      method: 'POST',
      version: 'v1',
      isActive: true,
      validation: {},
      steps: [{ name: 'testStep', type: 'LOG', message: 'test' }],
      response: {}
    };

    const res = await request(app)
      .post('/admin/workflows/validate')
      .set('x-api-key', 'test-key')
      .send({ config: validConfig });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isValid).toBe(true);
  });
});
