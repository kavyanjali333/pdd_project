import mongoose from 'mongoose';

const countrySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    isoCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 3,
    },
    region: {
      type: String,
      required: true,
      enum: ['North America', 'Europe', 'Asia', 'Middle East', 'Oceania', 'Other'],
    },
    capital: {
      type: String,
      trim: true,
      default: '',
    },
    currency: {
      type: String,
      trim: true,
      default: 'USD',
    },
    language: {
      type: String,
      trim: true,
      default: 'English',
    },
    description: {
      type: String,
      required: true,
    },
    highlights: {
      type: [String],
      default: [],
    },
    popular: {
      type: Boolean,
      default: false,
    },
    officialPortalUrl: {
      type: String,
      required: true,
      trim: true,
    },
    estimatedProcessingSummary: {
      type: String,
      default: '10-25 business days (estimate)',
    },
    startingFeeUsd: {
      type: Number,
      default: 120,
      min: 0,
    },
    disclaimer: {
      type: String,
      default:
        'Visa fees, processing timelines, and document rules shown here are estimates only. Always verify current requirements on the official government immigration portal before travel or submission.',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'Countries',
  }
);

countrySchema.index(
  { name: 'text', description: 'text', region: 'text' },
  { language_override: 'textSearchLanguage' }
);

const Country = mongoose.model('Country', countrySchema);
export default Country;
