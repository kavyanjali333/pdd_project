import { Router } from 'express';
import { sendChatMessage, getChatHistory } from '../controllers/chatbotController.js';
import { optionalAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/message', aiLimiter, optionalAuth, sendChatMessage);
router.get('/history', optionalAuth, getChatHistory);

export default router;
