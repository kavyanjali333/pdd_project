import mongoose from 'mongoose';

const visaTypeSchema = new mongoose.Schema(
  {
    country: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Country',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      enum: ['Tourist', 'Student', 'Business', 'Work'],
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    visaCode: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: true,
    },
    estimatedGovernmentFeeUsd: {
      type: Number,
      required: true,
      min: 0,
    },
    estimatedServiceFeeUsd: {
      type: Number,
      required: true,
      min: 0,
      default: 49,
    },
    estimatedProcessingDaysMin: {
      type: Number,
      required: true,
      min: 1,
    },
    estimatedProcessingDaysMax: {
      type: Number,
      required: true,
      min: 1,
    },
    validityPeriod: {
      type: String,
      default: 'Up to 6 months',
    },
    entryType: {
      type: String,
      enum: ['Single Entry', 'Multiple Entry', 'Depends on Embassy'],
      default: 'Multiple Entry',
    },
    maxStayDuration: {
      type: String,
      default: 'Up to 90 days per visit',
    },
    interviewRequired: {
      type: Boolean,
      default: false,
    },
    biometricsRequired: {
      type: Boolean,
      default: true,
    },
    isEstimateOnly: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'VisaTypes',
  }
);

visaTypeSchema.index({ country: 1, category: 1 }, { unique: true });

const VisaType = mongoose.model('VisaType', visaTypeSchema);
export default VisaType;
