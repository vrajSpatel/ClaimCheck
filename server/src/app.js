const fs = require('fs');
const path = require('path');
const express = require('express');
const { ZodError } = require('zod');
const { requireUser, requireRole } = require('./auth');
const { HttpError } = require('./errors');

const app = express();
app.use(express.json());

app.use('/api', require('./routes/session'));
app.use('/api/claims', requireUser, require('./routes/claims'));
app.use('/api/rules', requireUser, requireRole('ADMIN'), require('./routes/rules'));
app.use('/api/exports', requireUser, requireRole('FINANCE'), require('./routes/exports'));
app.use('/api/reports', requireUser, requireRole('FINANCE', 'ADMIN'), require('./routes/reports'));
app.use('/api', () => {
  throw new HttpError(404, 'Not found');
});

const clientDir = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDir)) {
  app.use(express.static(clientDir));
  app.use((req, res) => res.sendFile(path.join(clientDir, 'index.html')));
}

// Express only treats this as an error handler when it has four arguments
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: err.issues[0].message });
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Receipts can be up to 5 MB' });
  }
  if (err.status) return res.status(err.status).json({ error: err.message, details: err.details });

  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

module.exports = app;
