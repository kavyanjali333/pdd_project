import { Router } from 'express';
import { protect, requireRole } from '../middleware/auth.js';
import {
  getAdminAnalytics,
  listUsers,
  updateUserByAdmin,
  listAllCountriesAdmin,
  createCountryAdmin,
  updateCountryAdmin,
  deleteCountryAdmin,
  listVisaTypesAdmin,
  createVisaTypeAdmin,
  updateVisaTypeAdmin,
  deleteVisaTypeAdmin,
  listRequirementsAdmin,
  createRequirementAdmin,
  updateRequirementAdmin,
  deleteRequirementAdmin,
  listApplicationsAdmin,
  updateApplicationStatusAdmin,
  reviewDocumentAdmin,
  listPaymentsAdmin,
  updatePaymentStatusAdmin,
  listNotificationsAdmin,
  sendNotificationAdmin,
} from '../controllers/adminController.js';

const router = Router();

router.use(protect, requireRole('admin'));

router.get('/analytics', getAdminAnalytics);

router.get('/users', listUsers);
router.patch('/users/:id', updateUserByAdmin);

router.get('/countries', listAllCountriesAdmin);
router.post('/countries', createCountryAdmin);
router.put('/countries/:id', updateCountryAdmin);
router.delete('/countries/:id', deleteCountryAdmin);

router.get('/visa-types', listVisaTypesAdmin);
router.post('/visa-types', createVisaTypeAdmin);
router.put('/visa-types/:id', updateVisaTypeAdmin);
router.delete('/visa-types/:id', deleteVisaTypeAdmin);

router.get('/requirements', listRequirementsAdmin);
router.post('/requirements', createRequirementAdmin);
router.put('/requirements/:id', updateRequirementAdmin);
router.delete('/requirements/:id', deleteRequirementAdmin);

router.get('/applications', listApplicationsAdmin);
router.patch('/applications/:id/status', updateApplicationStatusAdmin);

router.patch('/documents/:id/review', reviewDocumentAdmin);

router.get('/payments', listPaymentsAdmin);
router.patch('/payments/:id', updatePaymentStatusAdmin);

router.get('/notifications', listNotificationsAdmin);
router.post('/notifications/send', sendNotificationAdmin);

export default router;
