import Document from '../models/Document.js';
import Application from '../models/Application.js';
import { verifyFileSignature } from '../middleware/upload.js';
import { analyzeDocumentWithOCR } from '../services/ocrClient.js';
import {
  saveUploadedFile,
  readLocalFile,
  fetchCloudinaryFileBuffer,
  deleteStoredFile,
} from '../services/storageService.js';
import { sendAndRecordNotification } from '../services/emailService.js';

export async function listMyDocuments(req, res, next) {
  try {
    const filter = { user: req.user._id };
    if (req.query.applicationId) {
      filter.application = req.query.applicationId;
    }
    const documents = await Document.find(filter)
      .populate('application', 'referenceNumber visaCategory status')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ documents });
  } catch (err) {
    next(err);
  }
}

export async function uploadAndVerifyDocument(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please attach a PDF, JPG, or PNG document file.' });
    }

    const isValidSig = verifyFileSignature(req.file.buffer, req.file.mimetype);
    if (!isValidSig) {
      return res.status(400).json({
        message: 'File contents do not match its declared extension/MIME type. Upload a valid PDF, JPG, or PNG.',
      });
    }

    const documentType = req.body.documentType || 'other';
    const applicationId = req.body.applicationId || null;

    if (applicationId) {
      const app = await Application.findOne({ _id: applicationId, user: req.user._id });
      if (!app) {
        return res.status(404).json({ message: 'Linked visa application not found.' });
      }
    }

    const stored = await saveUploadedFile({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      userId: req.user._id,
    });

    const ocrResult = await analyzeDocumentWithOCR({
      buffer: req.file.buffer,
      documentType,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
    });

    const doc = await Document.create({
      user: req.user._id,
      application: applicationId,
      documentType,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      storageDriver: stored.storageDriver,
      storageKey: stored.storageKey,
      cloudinaryUrl: stored.cloudinaryUrl,
      cloudinaryResourceType: stored.cloudinaryResourceType || '',
      verificationStatus: ocrResult.status || 'Needs Correction',
      ocrResult: {
        ocrMode: ocrResult.ocrMode || 'demo_fallback',
        confidence: ocrResult.confidence || 0,
        extractedTextPreview: ocrResult.extractedTextPreview || '',
        extractedFields: ocrResult.extractedFields || {},
        readability: ocrResult.readability || {},
        issues: ocrResult.issues || [],
        suggestions: ocrResult.suggestions || [],
        disclaimer: ocrResult.disclaimer || '',
      },
    });

    await sendAndRecordNotification({
      userId: req.user._id,
      email: null,
      title: `Document Pre-Check: ${doc.verificationStatus}`,
      message: `${req.file.originalname} (${documentType.replace(/_/g, ' ')}) was scanned with status: ${doc.verificationStatus}.`,
      type: 'document',
      relatedApplication: applicationId,
    });

    return res.status(201).json({
      message: `Document uploaded and analyzed (${doc.verificationStatus}).`,
      document: doc,
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadDocumentFile(req, res, next) {
  try {
    const doc = await Document.findById(req.params.id).select(
      '+storageKey +cloudinaryUrl +cloudinaryResourceType'
    );
    if (!doc) {
      return res.status(404).json({ message: 'Document not found.' });
    }

    const isOwner = String(doc.user) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied for this document.' });
    }

    const fileBuffer =
      doc.storageDriver === 'cloudinary'
        ? await fetchCloudinaryFileBuffer(doc)
        : await readLocalFile(doc.storageKey);

    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName)}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    return res.send(fileBuffer);
  } catch (err) {
    next(err);
  }
}

export async function deleteDocument(req, res, next) {
  try {
    const doc = await Document.findById(req.params.id).select('+storageKey +cloudinaryResourceType');
    if (!doc) {
      return res.status(404).json({ message: 'Document not found.' });
    }
    const isOwner = String(doc.user) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    await deleteStoredFile(doc);
    await doc.deleteOne();
    return res.json({ message: 'Document deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
