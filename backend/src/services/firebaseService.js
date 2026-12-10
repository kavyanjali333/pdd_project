import crypto from 'crypto';
import DeviceToken from '../models/DeviceToken.js';
import {
  getFirebaseAuth,
  getFirestoreDb,
  getFirebaseMessaging,
  isFirebaseAdminConfigured,
} from '../config/firebaseAdmin.js';

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex').slice(0, 32);
}

export function isFirebaseReady() {
  return isFirebaseAdminConfigured();
}

export async function verifyFirebaseIdToken(idToken, checkRevoked = true) {
  const auth = getFirebaseAuth();
  if (!auth) {
    const error = new Error(
      'Firebase Admin SDK is not configured on the backend yet. Add your Firebase service account credentials.'
    );
    error.statusCode = 503;
    throw error;
  }
  return auth.verifyIdToken(idToken, checkRevoked);
}

export async function syncUserRoleClaims(firebaseUid, role) {
  if (!firebaseUid) return;
  const auth = getFirebaseAuth();
  if (!auth) return;
  try {
    await auth.setCustomUserClaims(firebaseUid, { role: role === 'admin' ? 'admin' : 'user' });
  } catch (err) {
    console.warn(`[Firebase Claims Sync Skipped] ${err.message}`);
  }
}

export async function syncUserToFirestore(user) {
  if (!user?.firebaseUid) return false;
  const db = getFirestoreDb();
  if (!db) return false;

  try {
    const prefs = user.preferences || {};
    await db
      .collection('users')
      .doc(user.firebaseUid)
      .set(
        {
          uid: user.firebaseUid,
          mongoId: String(user._id),
          email: user.email,
          fullName: user.fullName || '',
          phone: user.phone || '',
          nationality: user.nationality || '',
          address: user.address || '',
          role: user.role === 'admin' ? 'admin' : 'user',
          isActive: user.isActive !== false,
          preferences: {
            emailNotifications: prefs.emailNotifications !== false,
            pushNotifications: prefs.pushNotifications !== false,
            theme: prefs.theme === 'dark' ? 'dark' : 'light',
          },
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    return true;
  } catch (err) {
    console.warn(`[Firestore User Sync Skipped] ${err.message}`);
    return false;
  }
}

export async function registerDeviceToken({ user, token, platform = 'web', deviceLabel = '' }) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken) {
    const err = new Error('FCM device token is required.');
    err.statusCode = 400;
    throw err;
  }

  const normalizedPlatform = platform === 'android' ? 'android' : 'web';
  const tokenHash = hashToken(cleanToken);

  // Deactivate duplicate registrations of this same physical token under other users
  await DeviceToken.updateMany(
    { tokenHash, user: { $ne: user._id } },
    { isActive: false }
  );

  const record = await DeviceToken.findOneAndUpdate(
    { user: user._id, tokenHash },
    {
      user: user._id,
      firebaseUid: user.firebaseUid || '',
      token: cleanToken,
      tokenHash,
      platform: normalizedPlatform,
      deviceLabel: String(deviceLabel || '').slice(0, 120),
      isActive: true,
      lastSeenAt: new Date(),
    },
    { upsert: true, new: true }
  );

  const db = getFirestoreDb();
  if (db && user.firebaseUid) {
    try {
      await db
        .collection('users')
        .doc(user.firebaseUid)
        .collection('deviceTokens')
        .doc(tokenHash)
        .set(
          {
            tokenHash,
            platform: normalizedPlatform,
            deviceLabel: record.deviceLabel,
            isActive: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
    } catch (err) {
      console.warn(`[Firestore DeviceToken Sync Skipped] ${err.message}`);
    }
  }

  return record;
}

export async function unregisterDeviceToken({ userId, firebaseUid = '', token }) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken) return;
  const tokenHash = hashToken(cleanToken);

  await DeviceToken.updateOne({ user: userId, tokenHash }, { isActive: false });

  const db = getFirestoreDb();
  if (db && firebaseUid) {
    try {
      await db
        .collection('users')
        .doc(firebaseUid)
        .collection('deviceTokens')
        .doc(tokenHash)
        .delete();
    } catch (err) {
      console.warn(`[Firestore DeviceToken Delete Skipped] ${err.message}`);
    }
  }
}

export async function syncNotificationToFirestore({ firebaseUid, notification }) {
  if (!firebaseUid || !notification) return false;
  const db = getFirestoreDb();
  if (!db) return false;

  try {
    await db
      .collection('users')
      .doc(firebaseUid)
      .collection('notifications')
      .doc(String(notification._id))
      .set(
        {
          id: String(notification._id),
          title: notification.title,
          message: notification.message,
          type: notification.type || 'system',
          relatedApplication: notification.relatedApplication
            ? String(notification.relatedApplication)
            : null,
          isRead: Boolean(notification.isRead),
          emailDeliveryStatus: notification.emailDeliveryStatus || 'skipped',
          createdAt: notification.createdAt
            ? new Date(notification.createdAt).toISOString()
            : new Date().toISOString(),
        },
        { merge: true }
      );
    return true;
  } catch (err) {
    console.warn(`[Firestore Notification Sync Skipped] ${err.message}`);
    return false;
  }
}

export async function syncNotificationReadToFirestore({
  firebaseUid,
  notificationId,
  isRead = true,
}) {
  if (!firebaseUid || !notificationId) return;
  const db = getFirestoreDb();
  if (!db) return;
  try {
    await db
      .collection('users')
      .doc(firebaseUid)
      .collection('notifications')
      .doc(String(notificationId))
      .set({ isRead: Boolean(isRead) }, { merge: true });
  } catch (err) {
    console.warn(`[Firestore Read Sync Skipped] ${err.message}`);
  }
}

export async function markAllNotificationsReadInFirestore(firebaseUid) {
  if (!firebaseUid) return;
  const db = getFirestoreDb();
  if (!db) return;
  try {
    const snap = await db
      .collection('users')
      .doc(firebaseUid)
      .collection('notifications')
      .where('isRead', '==', false)
      .limit(200)
      .get();
    if (snap.empty) return;
    const batch = db.batch();
    snap.docs.forEach((docSnap) => {
      batch.set(docSnap.ref, { isRead: true }, { merge: true });
    });
    await batch.commit();
  } catch (err) {
    console.warn(`[Firestore MarkAllRead Skipped] ${err.message}`);
  }
}

export async function sendPushNotificationToUser({ user, notification }) {
  const messaging = getFirebaseMessaging();
  if (!messaging) {
    return { status: 'skipped', reason: 'fcm_not_configured' };
  }
  if (user?.preferences?.pushNotifications === false) {
    return { status: 'skipped', reason: 'user_opted_out' };
  }

  const tokens = await DeviceToken.find({
    user: user._id,
    isActive: true,
  }).lean();

  if (tokens.length === 0) {
    return { status: 'skipped', reason: 'no_device_tokens' };
  }

  const uniqueTokenStrings = [...new Set(tokens.map((t) => t.token).filter(Boolean))];
  if (uniqueTokenStrings.length === 0) {
    return { status: 'skipped', reason: 'no_device_tokens' };
  }

  try {
    const response = await messaging.sendEachForMulticast({
      tokens: uniqueTokenStrings,
      notification: {
        title: notification.title,
        body: notification.message,
      },
      data: {
        notificationId: String(notification._id),
        type: String(notification.type || 'system'),
        relatedApplication: notification.relatedApplication
          ? String(notification.relatedApplication)
          : '',
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'easyvisa_updates',
          sound: 'default',
        },
      },
      webpush: {
        headers: { Urgency: 'high' },
      },
    });

    const invalidHashes = [];
    response.responses.forEach((resItem, idx) => {
      if (!resItem.success) {
        const code = resItem.error?.code || '';
        if (
          code.includes('registration-token-not-registered') ||
          code.includes('invalid-registration-token')
        ) {
          invalidHashes.push(hashToken(uniqueTokenStrings[idx]));
        }
      }
    });

    if (invalidHashes.length > 0) {
      await DeviceToken.updateMany(
        { user: user._id, tokenHash: { $in: invalidHashes } },
        { isActive: false }
      );
    }

    if (response.successCount === uniqueTokenStrings.length) {
      return { status: 'sent', successCount: response.successCount };
    }
    if (response.successCount > 0) {
      return { status: 'partial', successCount: response.successCount };
    }
    return { status: 'failed', reason: 'all_tokens_failed' };
  } catch (err) {
    console.warn(`[FCM Send Failed] ${err.message}`);
    return { status: 'failed', reason: err.message };
  }
}
