import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['application', 'document', 'payment', 'system', 'admin'],
      default: 'system',
    },
    relatedApplication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    emailDeliveryStatus: {
      type: String,
      enum: ['sent', 'demo_logged', 'failed', 'skipped'],
      default: 'skipped',
    },
    pushDeliveryStatus: {
      type: String,
      enum: ['sent', 'partial', 'failed', 'skipped'],
      default: 'skipped',
    },
    dedupeKey: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
    collection: 'Notifications',
  }
);

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
