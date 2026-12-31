const os = require('os');
const path = require('path');

const url =
  process.env.TEST_DATABASE_URL ||
  'postgresql://claimcheck:claimcheck@localhost:5433/claimcheck_test';

// Each Jest worker gets its own database so test files can run at the same time
const workerUrl = (worker) => `${url}_${worker}`;

process.env.DATABASE_URL = workerUrl(process.env.JEST_WORKER_ID || 1);
process.env.JWT_SECRET = 'test-secret';
process.env.SECOND_APPROVAL_LIMIT = '2000';
process.env.UPLOAD_DIR = path.join(os.tmpdir(), 'claimcheck-test-uploads');

module.exports = { workerUrl };
