import { Router } from 'express';
import {
  listMyPayments,
  createPaymentOrderHandler,
  verifyPaymentHandler,
  getPaymentReceipt,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/my', listMyPayments);
router.post('/create-order', createPaymentOrderHandler);
router.post('/verify', verifyPaymentHandler);
router.get('/:id/receipt', getPaymentReceipt);

export default router;
