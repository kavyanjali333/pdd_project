import mongoose from 'mongoose';

const deviceTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    firebaseUid: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    token: {
      type: String,
      required: true,
      trim: true,
    },
    tokenHash: {
      type: String,
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ['web', 'android'],
      default: 'web',
    },
    deviceLabel: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'DeviceTokens',
  }
);

deviceTokenSchema.index({ user: 1, tokenHash: 1 }, { unique: true });

const DeviceToken = mongoose.model('DeviceToken', deviceTokenSchema);
export default DeviceToken;
