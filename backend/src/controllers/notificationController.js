import Notification from '../models/Notification.js';
import User from '../models/User.js';
import {
  registerDeviceToken,
  unregisterDeviceToken,
  syncNotificationReadToFirestore,
  markAllNotificationsReadInFirestore,
  syncUserToFirestore,
} from '../services/firebaseService.js';

export async function listMyNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notif) {
      return res.status(404).json({ message: 'Notification not found.' });
    }
    if (req.user.firebaseUid) {
      await syncNotificationReadToFirestore({
        firebaseUid: req.user.firebaseUid,
        notificationId: notif._id,
        isRead: true,
      });
    }
    return res.json({ notification: notif });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    if (req.user.firebaseUid) {
      await markAllNotificationsReadInFirestore(req.user.firebaseUid);
    }
    return res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
}

export async function registerMyDeviceToken(req, res, next) {
  try {
    const { token, platform = 'web', deviceLabel = '' } = req.body;
    const record = await registerDeviceToken({
      user: req.user,
      token,
      platform,
      deviceLabel,
    });
    return res.status(201).json({
      message: 'Device notification token registered.',
      deviceToken: {
        id: record._id,
        platform: record.platform,
        deviceLabel: record.deviceLabel,
        lastSeenAt: record.lastSeenAt,
      },
    });
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  }
}

export async function unregisterMyDeviceToken(req, res, next) {
  try {
    const { token } = req.body;
    await unregisterDeviceToken({
      userId: req.user._id,
      firebaseUid: req.user.firebaseUid || '',
      token,
    });
    return res.json({ message: 'Device notification token removed.' });
  } catch (err) {
    next(err);
  }
}

export async function updateMyNotificationPreferences(req, res, next) {
  try {
    const { emailNotifications, pushNotifications, theme } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    user.preferences = {
      emailNotifications:
        typeof emailNotifications === 'boolean'
          ? emailNotifications
          : user.preferences?.emailNotifications !== false,
      pushNotifications:
        typeof pushNotifications === 'boolean'
          ? pushNotifications
          : user.preferences?.pushNotifications !== false,
      theme:
        theme === 'dark' || theme === 'light'
          ? theme
          : user.preferences?.theme || 'light',
    };
    await user.save();
    await syncUserToFirestore(user);
    return res.json({
      message: 'Notification preferences updated.',
      preferences: user.preferences,
    });
  } catch (err) {
    next(err);
  }
}
