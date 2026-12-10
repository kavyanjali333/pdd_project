import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import axios from 'axios';
import { v2 as cloudinary } from 'cloudinary';
import env from '../config/env.js';

export function isCloudinaryReady() {
  return (
    env.storageDriver === 'cloudinary' &&
    Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret)
  );
}

function ensureCloudinaryConfigured() {
  if (isCloudinaryReady()) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
    });
  }
}

ensureCloudinaryConfigured();

function resolveCloudinaryResourceType(doc) {
  if (doc?.cloudinaryResourceType) return doc.cloudinaryResourceType;
  if (doc?.cloudinaryUrl?.includes('/raw/')) return 'raw';
  return doc?.mimeType === 'application/pdf' ? 'image' : 'image';
}

export async function saveUploadedFile({ buffer, originalName, mimeType, userId }) {
  const safeExt = path.extname(originalName || '').toLowerCase() || '.bin';
  const uniqueName = `${crypto.randomUUID()}${safeExt}`;

  if (env.storageDriver === 'cloudinary') {
    if (!isCloudinaryReady()) {
      if (env.isProd) {
        throw new Error(
          'Cloudinary storage is enabled in production, but Cloudinary credentials are missing.'
        );
      }
    } else {
      ensureCloudinaryConfigured();
      const base64 = `data:${mimeType};base64,${buffer.toString('base64')}`;
      const uploaded = await cloudinary.uploader.upload(base64, {
        folder: `hassle-free-visa/${userId}`,
        resource_type: 'auto',
        type: 'authenticated',
        public_id: path.parse(uniqueName).name,
      });
      return {
        storageDriver: 'cloudinary',
        storageKey: uploaded.public_id,
        cloudinaryUrl: uploaded.secure_url,
        cloudinaryResourceType: uploaded.resource_type || 'image',
      };
    }
  }

  const userDir = path.join(env.uploadDir, String(userId));
  await fs.mkdir(userDir, { recursive: true });
  const relativeKey = path.join(String(userId), uniqueName);
  const fullPath = path.join(env.uploadDir, relativeKey);
  await fs.writeFile(fullPath, buffer);

  return {
    storageDriver: 'local',
    storageKey: relativeKey,
    cloudinaryUrl: '',
    cloudinaryResourceType: '',
  };
}

export function getCloudinarySignedDownloadUrl(doc, expiresSeconds = 120) {
  if (!isCloudinaryReady()) {
    throw new Error('Cloudinary is not configured for signed document downloads.');
  }
  ensureCloudinaryConfigured();
  const ext = path.extname(doc.originalName || '').slice(1).toLowerCase() || undefined;
  const resourceType = resolveCloudinaryResourceType(doc);
  const expiresAt = Math.floor(Date.now() / 1000) + expiresSeconds;

  return cloudinary.utils.private_download_url(doc.storageKey, ext, {
    resource_type: resourceType,
    type: 'authenticated',
    expires_at: expiresAt,
  });
}

export async function fetchCloudinaryFileBuffer(doc) {
  const signedUrl = getCloudinarySignedDownloadUrl(doc);
  const response = await axios.get(signedUrl, {
    responseType: 'arraybuffer',
    timeout: 20000,
  });
  return Buffer.from(response.data);
}

export async function readLocalFile(storageKey) {
  const normalized = path.normalize(storageKey).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.resolve(env.uploadDir, normalized);
  if (!fullPath.startsWith(path.resolve(env.uploadDir))) {
    throw new Error('Invalid storage path access attempt.');
  }
  return fs.readFile(fullPath);
}

export async function deleteStoredFile(doc) {
  if (!doc) return;
  if (doc.storageDriver === 'cloudinary' && doc.storageKey && isCloudinaryReady()) {
    try {
      ensureCloudinaryConfigured();
      await cloudinary.uploader.destroy(doc.storageKey, {
        type: 'authenticated',
        resource_type: resolveCloudinaryResourceType(doc),
      });
    } catch {
      // Ignore cleanup failure
    }
    return;
  }

  if (doc.storageKey) {
    try {
      const normalized = path.normalize(doc.storageKey).replace(/^(\.\.[/\\])+/, '');
      const fullPath = path.resolve(env.uploadDir, normalized);
      if (fullPath.startsWith(path.resolve(env.uploadDir))) {
        await fs.unlink(fullPath);
      }
    } catch {
      // File may already be absent
    }
  }
}
