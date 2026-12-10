import { Router } from 'express';
import { runEligibilityAssessment } from '../controllers/eligibilityController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.post('/assess', optionalAuth, runEligibilityAssessment);

export default router;
