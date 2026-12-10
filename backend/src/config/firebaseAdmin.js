import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import env from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_PROJECT_ID = 'haevisa-8de43';
const DEFAULT_SERVICE_ACCOUNT_PATH = path.resolve(
  __dirname,
  '../../secrets/firebase-service-account.json'
);

let initializedApp = null;
let initAttempted = false;
let initError = null;
let resolvedProjectId = DEFAULT_PROJECT_ID;

function loadServiceAccountCredential() {
  if (env.firebase?.serviceAccountJson) {
    return JSON.parse(env.firebase.serviceAccountJson);
  }

  const candidatePath = env.firebase?.serviceAccountPath
    ? path.resolve(__dirname, '../../', env.firebase.serviceAccountPath)
    : DEFAULT_SERVICE_ACCOUNT_PATH;

  if (fs.existsSync(candidatePath)) {
    return JSON.parse(fs.readFileSync(candidatePath, 'utf8'));
  }

  if (env.firebase?.clientEmail && env.firebase?.privateKey) {
    return {
      project_id: env.firebase.projectId || DEFAULT_PROJECT_ID,
      client_email: env.firebase.clientEmail,
      private_key: env.firebase.privateKey.replace(/\\n/g, '\n'),
    };
  }

  return null;
}

export function initFirebaseAdmin() {
  if (initAttempted) return initializedApp;
  initAttempted = true;

  try {
    const existingApps = getApps();
    if (existingApps.length > 0) {
      initializedApp = existingApps[0];
      return initializedApp;
    }

    const serviceAccount = loadServiceAccountCredential();
    if (!serviceAccount) {
      initError =
        'Firebase Admin service account is not configured yet. Add backend/secrets/firebase-service-account.json or FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY.';
      return null;
    }

    resolvedProjectId =
      serviceAccount.project_id || env.firebase?.projectId || DEFAULT_PROJECT_ID;

    initializedApp = initializeApp({
      credential: cert(serviceAccount),
      projectId: resolvedProjectId,
    });
    initError = null;
    return initializedApp;
  } catch (err) {
    initError = err.message;
    console.warn(`[Firebase Admin] Initialization skipped: ${err.message}`);
    return null;
  }
}

export function isFirebaseAdminConfigured() {
  return Boolean(initFirebaseAdmin());
}

export function getFirebaseAuth() {
  const app = initFirebaseAdmin();
  return app ? getAuth(app) : null;
}

export function getFirestoreDb() {
  const app = initFirebaseAdmin();
  return app ? getFirestore(app) : null;
}

export function getFirebaseMessaging() {
  const app = initFirebaseAdmin();
  return app ? getMessaging(app) : null;
}

export function getFirebaseAdminStatus() {
  const app = initFirebaseAdmin();
  return {
    configured: Boolean(app),
    projectId: resolvedProjectId,
    authReady: Boolean(app),
    firestoreReady: Boolean(app),
    messagingReady: Boolean(app),
    reason: app ? null : initError,
  };
}
