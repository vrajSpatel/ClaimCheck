const { exec } = require('child_process');
const path = require('path');
const { promisify } = require('util');
const { workerUrl } = require('./env');

const migrate = (worker) =>
  promisify(exec)('npx prisma migrate deploy', {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: workerUrl(worker) },
  });

module.exports = ({ maxWorkers }) =>
  Promise.all(Array.from({ length: maxWorkers }, (_, index) => migrate(index + 1)));
