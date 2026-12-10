import mongoose from 'mongoose';

export const APPLICATION_STATUSES = [
  'Draft',
  'Submitted',
  'Under Verification',
  'Documents Required',
  'Processing',
  'Completed',
];

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      required: true,
    },
    comment: {
      type: String,
      default: '',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedByRole: {
      type: String,
      enum: ['user', 'admin', 'system'],
      default: 'system',
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    referenceNumber: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    country: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Country',
      required: true,
    },
    visaType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VisaType',
      required: true,
    },
    visaCategory: {
      type: String,
      enum: ['Tourist', 'Student', 'Business', 'Work'],
      required: true,
    },
    personalInfo: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      dateOfBirth: { type: Date, required: true },
      nationality: { type: String, required: true, trim: true },
      gender: { type: String, enum: ['Male', 'Female', 'Non-binary', 'Prefer not to say'], default: 'Prefer not to say' },
      maritalStatus: { type: String, default: 'Single' },
      residentialAddress: { type: String, required: true, trim: true },
      occupation: { type: String, trim: true, default: '' },
    },
    passportDetails: {
      passportNumberEncrypted: { type: String, required: true, select: false },
      passportNumberMasked: { type: String, required: true },
      issuingCountry: { type: String, required: true, trim: true },
      issueDate: { type: Date, required: true },
      expiryDate: { type: Date, required: true },
    },
    travelDetails: {
      intendedArrivalDate: { type: Date, required: true },
      intendedDepartureDate: { type: Date, required: true },
      travelPurpose: { type: String, required: true, trim: true },
      accommodationAddress: { type: String, trim: true, default: '' },
      hasPriorVisas: { type: Boolean, default: false },
      priorRefusalHistory: { type: Boolean, default: false },
      priorRefusalNotes: { type: String, trim: true, default: '' },
    },
    additionalNotes: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Draft',
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    estimatedGovernmentFeeUsd: {
      type: Number,
      default: 0,
    },
    estimatedServiceFeeUsd: {
      type: Number,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Pending', 'Paid', 'Refunded'],
      default: 'Unpaid',
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'Applications',
  }
);

const Application = mongoose.model('Application', applicationSchema);
export default Application;
