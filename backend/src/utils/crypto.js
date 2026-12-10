import crypto from 'crypto';
import env from '../config/env.js';

function getKeyBuffer() {
  return crypto.createHash('sha256').update(String(env.encryptionKey)).digest();
}

/**
 * Encrypt sensitive strings (such as passport numbers) at rest using AES-256-GCM.
 */
export function encryptSensitive(plainText) {
  if (!plainText) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKeyBuffer(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt AES-256-GCM values safely.
 */
export function decryptSensitive(cipherText) {
  if (!cipherText || !String(cipherText).includes(':')) return cipherText || '';
  const parts = String(cipherText).split(':');
  if (parts.length !== 3) return '';
  try {
    const [ivHex, tagHex, dataHex] = parts;
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getKeyBuffer(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

/**
 * Mask passport or national ID strings for safe UI display and audit logs.
 */
export function maskIdentifier(value) {
  if (!value) return '';
  const clean = String(value).trim();
  if (clean.length <= 4) return '*'.repeat(clean.length);
  return `${clean.slice(0, 2)}${'*'.repeat(clean.length - 4)}${clean.slice(-2)}`;
}
