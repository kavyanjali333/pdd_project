import multer from 'multer';
import path from 'path';
import env from '../config/env.js';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);

const storage = multer.memoryStorage();

export const uploadDocumentMiddleware = multer({
  storage,
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      const err = new Error('Invalid file type. Only PDF, JPG, JPEG, and PNG files are allowed.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

/**
 * Inspect magic bytes to prevent MIME/extension spoofing.
 */
export function verifyFileSignature(buffer, mimetype) {
  if (!buffer || buffer.length < 4) return false;
  const isPdf = buffer.slice(0, 4).toString('ascii') === '%PDF';
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;

  if (mimetype === 'application/pdf') return isPdf;
  if (mimetype === 'image/jpeg' || mimetype === 'image/jpg') return isJpeg;
  if (mimetype === 'image/png') return isPng;
  return false;
}
