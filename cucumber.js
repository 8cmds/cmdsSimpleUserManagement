// Sets the TypeScript project for ts-node before Cucumber loads step definitions
process.env.TS_NODE_PROJECT = require('path').join(__dirname, 'tsconfig.e2e.json');
process.env.DISABLE_RATE_LIMIT = 'true';

module.exports = {
  default: {
    requireModule: ['ts-node/register'],
    require: ['e2e/support/**/*.ts', 'e2e/steps/**/*.ts'],
    paths: ['e2e/features/**/*.feature'],
    format: ['progress-bar', 'html:e2e/reports/e2e-report.html'],
    parallel: 1,
    timeout: 30000,
    // @rate-limit scenarios alter shared server state and must be run in isolation
    tags: 'not @rate-limit',
  },
};
