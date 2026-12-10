import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { deleteToken, getToken, onMessage } from 'firebase/messaging';
import {
  FIREBASE_VAPID_KEY,
  FIREBASE_WEB_CONFIG,
  getFirebaseAuthClient,
  getFirebaseMessagingClient,
  getFirestoreClient,
  isFirebaseConfigured,
} from '../config/firebase';
import api from './api';

const FCM_TOKEN_STORAGE_KEY = 'hfv_fcm_web_token';

export async function signInWithFirebaseEmail(email, password) {
  const auth = getFirebaseAuthClient();
  if (!auth) throw new Error('Firebase authentication is not configured.');
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const idToken = await credential.user.getIdToken();
  return { firebaseUser: credential.user, idToken };
}

export async function registerWithFirebaseEmail({ fullName, email, password }) {
  const auth = getFirebaseAuthClient();
  if (!auth) throw new Error('Firebase authentication is not configured.');
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (fullName?.trim()) {
    await updateProfile(credential.user, { displayName: fullName.trim() });
  }
  const idToken = await credential.user.getIdToken(true);
  return { firebaseUser: credential.user, idToken };
}

export async function sendFirebasePasswordReset(email) {
  const auth = getFirebaseAuthClient();
  if (!auth) {
    throw new Error('Password reset via email requires Firebase Web SDK configuration.');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export function subscribeFirebaseAuth(callback) {
  const auth = getFirebaseAuthClient();
  if (!auth) return () => {};
  return onAuthStateChanged(auth, callback);
}

export async function signOutFirebaseClient() {
  const storedToken = localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
  if (storedToken) {
    try {
      await api.delete('/notifications/device-token', { data: { token: storedToken } });
    } catch {
      // Best effort cleanup
    }
    try {
      const messaging = await getFirebaseMessagingClient();
      if (messaging) await deleteToken(messaging);
    } catch {
      // Ignore browser token deletion errors
    }
    localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
  }

  const auth = getFirebaseAuthClient();
  if (auth) {
    await signOut(auth);
  }
}

export async function requestWebPushPermissionAndRegister() {
  if (
    !isFirebaseConfigured() ||
    !FIREBASE_VAPID_KEY ||
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator)
  ) {
    return { status: 'unsupported' };
  }

  const permission =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();

  if (permission !== 'granted') {
    return { status: 'denied' };
  }

  const messaging = await getFirebaseMessagingClient();
  if (!messaging) {
    return { status: 'unsupported' };
  }

  const swParams = new URLSearchParams({
    apiKey: FIREBASE_WEB_CONFIG.apiKey,
    authDomain: FIREBASE_WEB_CONFIG.authDomain,
    projectId: FIREBASE_WEB_CONFIG.projectId,
    storageBucket: FIREBASE_WEB_CONFIG.storageBucket,
    messagingSenderId: FIREBASE_WEB_CONFIG.messagingSenderId,
    appId: FIREBASE_WEB_CONFIG.appId,
  });

  const registration = await navigator.serviceWorker.register(
    `/firebase-messaging-sw.js?${swParams.toString()}`
  );

  const fcmToken = await getToken(messaging, {
    vapidKey: FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });

  if (!fcmToken) {
    return { status: 'no_token' };
  }

  const previousToken = localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
  if (previousToken !== fcmToken) {
    await api.post('/notifications/device-token', {
      token: fcmToken,
      platform: 'web',
      deviceLabel: navigator.userAgent.slice(0, 80),
    });
    localStorage.setItem(FCM_TOKEN_STORAGE_KEY, fcmToken);
  }

  return { status: 'registered', token: fcmToken };
}

export async function listenForegroundPushMessages(onPayload) {
  const messaging = await getFirebaseMessagingClient();
  if (!messaging) return () => {};
  return onMessage(messaging, (payload) => {
    onPayload?.(payload);
  });
}

export function subscribeUserProfileFirestore(firebaseUid, onProfileChange) {
  const db = getFirestoreClient();
  if (!db || !firebaseUid) return () => {};
  return onSnapshot(
    doc(db, 'users', firebaseUid),
    (snapshot) => {
      if (snapshot.exists()) {
        onProfileChange?.(snapshot.data());
      }
    },
    () => {}
  );
}

export function subscribeNotificationsFirestore(firebaseUid, onNotificationsChange) {
  const db = getFirestoreClient();
  if (!db || !firebaseUid) return () => {};
  const q = query(
    collection(db, 'users', firebaseUid, 'notifications'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          _id: d.id || docSnap.id,
          id: d.id || docSnap.id,
          title: d.title || '',
          message: d.message || '',
          type: d.type || 'system',
          relatedApplication: d.relatedApplication || null,
          isRead: Boolean(d.isRead),
          createdAt: d.createdAt || new Date().toISOString(),
        };
      });
      onNotificationsChange?.(items);
    },
    () => {}
  );
}

export async function updatePreferencesFirestore(firebaseUid, preferences) {
  const db = getFirestoreClient();
  if (!db || !firebaseUid) return;
  await setDoc(
    doc(db, 'users', firebaseUid),
    {
      preferences,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}
