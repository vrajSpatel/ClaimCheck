const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { HttpError } = require('./errors');

const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const allowed = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const extension = (file) => path.extname(file.originalname).toLowerCase();

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, done) => done(null, crypto.randomUUID() + extension(file)),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, done) {
    if (allowed[extension(file)] === file.mimetype) return done(null, true);
    done(new HttpError(400, 'Receipts must be a PDF, PNG or JPG file'));
  },
}).single('receipt');

const receiptPath = (name) => path.join(uploadDir, name);

const deleteReceipt = (name) => name && fs.promises.rm(receiptPath(name), { force: true });

module.exports = { upload, receiptPath, deleteReceipt };
