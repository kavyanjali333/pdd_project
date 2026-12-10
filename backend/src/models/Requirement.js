import mongoose from 'mongoose';

const requirementSchema = new mongoose.Schema(
  {
    country: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Country',
      required: true,
      index: true,
    },
    visaType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VisaType',
      required: true,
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
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    isMandatory: {
      type: Boolean,
      default: true,
    },
    acceptedFormats: {
      type: [String],
      default: ['PDF', 'JPG', 'PNG'],
    },
    tips: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    collection: 'Requirements',
  }
);

const Requirement = mongoose.model('Requirement', requirementSchema);
export default Requirement;
