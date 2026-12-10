import { Router } from 'express';
import {
  getDashboardSummary,
  listMyApplications,
  getApplicationById,
  createApplication,
  updateApplication,
  submitApplication,
  deleteDraftApplication,
} from '../controllers/applicationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/dashboard-summary', getDashboardSummary);
router.get('/my', listMyApplications);
router.get('/:id', getApplicationById);
router.post('/', createApplication);
router.put('/:id', updateApplication);
router.post('/:id/submit', submitApplication);
router.delete('/:id', deleteDraftApplication);

export default router;
