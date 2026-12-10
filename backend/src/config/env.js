import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

const INSECURE_PLACEHOLDERS = new Set([
  'dev-only-jwt-secret-change-in-production',
  'dev-only-32-char-encryption-key!',
  'change_this_to_a_strong_64_char_random_secret_key',
  'change_this_32_char_secret_key_!',
  'replace_with_a_long_random_secret_at_least_32_chars',
]);

const env = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || (isProd ? '' : 'mongodb://127.0.0.1:27017/hassle_free_visa'),
  jwtSecret: process.env.JWT_SECRET || (isProd ? '' : 'dev-only-jwt-secret-change-in-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  encryptionKey:
    process.env.ENCRYPTION_KEY || (isProd ? '' : 'dev-only-32-char-encryption-key!'),
  ocrServiceUrl: process.env.OCR_SERVICE_URL || 'http://127.0.0.1:8000',
  ocrApiKey: process.env.OCR_API_KEY || '',
  ocrTimeoutMs: Number(process.env.OCR_TIMEOUT_MS || (isProd ? 45000 : 25000)),
  storageDriver: process.env.STORAGE_DRIVER || 'local',
  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads'),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB || 5),
  adminSeed: {
    email: process.env.ADMIN_SEED_EMAIL || '',
    password: process.env.ADMIN_SEED_PASSWORD || '',
    fullName: process.env.ADMIN_SEED_NAME || 'System Administrator',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  ai: {
    provider: process.env.AI_PROVIDER || 'demo',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'Hassle-Free Visa Assistance <no-reply@hasslefreevisa.local>',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
  },
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || 'haevisa-8de43',
    serviceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '',
    serviceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: process.env.FIREBASE_PRIVATE_KEY || '',
  },
};

export function validateProductionEnv(targetEnv = env) {
  if (targetEnv.nodeEnv !== 'production') return;

  const errors = [];
  if (!targetEnv.mongodbUri) {
    errors.push('MONGODB_URI is required in production.');
  }
  if (
    !targetEnv.jwtSecret ||
    targetEnv.jwtSecret.length < 32 ||
    INSECURE_PLACEHOLDERS.has(targetEnv.jwtSecret)
  ) {
    errors.push('JWT_SECRET must be a strong unique secret (>= 32 chars) in production.');
  }
  if (
    !targetEnv.encryptionKey ||
    targetEnv.encryptionKey.length < 32 ||
    INSECURE_PLACEHOLDERS.has(targetEnv.encryptionKey)
  ) {
    errors.push('ENCRYPTION_KEY must be a strong unique key (>= 32 chars) in production.');
  }
  if (
    targetEnv.adminSeed.email &&
    (!targetEnv.adminSeed.password || targetEnv.adminSeed.password.length < 12)
  ) {
    errors.push('ADMIN_SEED_PASSWORD must be at least 12 characters when ADMIN_SEED_EMAIL is set.');
  }
  if (
    targetEnv.storageDriver === 'cloudinary' &&
    (!targetEnv.cloudinary?.cloudName ||
      !targetEnv.cloudinary?.apiKey ||
      !targetEnv.cloudinary?.apiSecret)
  ) {
    errors.push(
      'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are required when STORAGE_DRIVER=cloudinary in production.'
    );
  }

  if (errors.length > 0) {
    throw new Error(`Production configuration error:\n- ${errors.join('\n- ')}`);
  }
}

export default env;
