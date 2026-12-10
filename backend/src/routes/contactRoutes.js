import { Router } from 'express';
import { body } from 'express-validator';
import { submitContactInquiry } from '../controllers/contactController.js';
import { contactLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post(
  '/',
  contactLimiter,
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Name is required.'),
    body('email').isEmail().withMessage('Valid email is required.'),
    body('subject').trim().isLength({ min: 3 }).withMessage('Subject is required.'),
    body('message').trim().isLength({ min: 10 }).withMessage('Message must be at least 10 characters.'),
  ],
  submitContactInquiry
);

export default router;
