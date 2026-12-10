import { Router } from 'express';
import {
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  registerMyDeviceToken,
  unregisterMyDeviceToken,
  updateMyNotificationPreferences,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/my', listMyNotifications);
router.post('/device-token', registerMyDeviceToken);
router.delete('/device-token', unregisterMyDeviceToken);
router.put('/preferences', updateMyNotificationPreferences);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', markNotificationRead);

export default router;
