const YAML = require('yamljs');
const path = require('path');
const swaggerUi = require('swagger-ui-express');

function mountSwagger(app) {
  const swaggerDocument = YAML.load(path.join(__dirname, '..', '..', 'docs', 'swagger.yaml'));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

module.exports = mountSwagger;
