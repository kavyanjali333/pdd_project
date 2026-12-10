import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      default: null,
      index: true,
    },
    documentType: {
      type: String,
      required: true,
      enum: [
        'passport',
        'photograph',
        'bank_statement',
        'invitation_letter',
        'employment_letter',
        'travel_itinerary',
        'admission_letter',
        'health_insurance',
        'other',
      ],
    },
    originalName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
    },
    storageDriver: {
      type: String,
      enum: ['local', 'cloudinary'],
      default: 'local',
    },
    storageKey: {
      type: String,
      required: true,
      select: false,
    },
    cloudinaryUrl: {
      type: String,
      default: '',
      select: false,
    },
    cloudinaryResourceType: {
      type: String,
      default: '',
      select: false,
    },
    verificationStatus: {
      type: String,
      enum: ['Pending', 'Verified', 'Needs Correction', 'Missing Information'],
      default: 'Pending',
    },
    ocrResult: {
      ocrMode: { type: String, default: '' },
      confidence: { type: Number, default: 0 },
      extractedTextPreview: { type: String, default: '' },
      extractedFields: { type: mongoose.Schema.Types.Mixed, default: {} },
      readability: { type: mongoose.Schema.Types.Mixed, default: {} },
      issues: { type: [String], default: [] },
      suggestions: { type: [String], default: [] },
      disclaimer: { type: String, default: '' },
    },
    adminReviewNote: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    collection: 'Documents',
  }
);

const Document = mongoose.model('Document', documentSchema);
export default Document;
