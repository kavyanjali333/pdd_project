import { Router } from 'express';
import {
  listMyDocuments,
  uploadAndVerifyDocument,
  downloadDocumentFile,
  deleteDocument,
} from '../controllers/documentController.js';
import { protect } from '../middleware/auth.js';
import { uploadDocumentMiddleware } from '../middleware/upload.js';

const router = Router();

router.use(protect);
router.get('/my', listMyDocuments);
router.post('/upload', uploadDocumentMiddleware.single('file'), uploadAndVerifyDocument);
router.get('/:id/file', downloadDocumentFile);
router.delete('/:id', deleteDocument);

export default router;
