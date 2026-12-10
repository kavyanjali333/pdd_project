import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    estimatedGovernmentFeeUsd: {
      type: Number,
      required: true,
      min: 0,
    },
    serviceFeeUsd: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmountUsd: {
      type: Number,
      required: true,
      min: 0,
    },
    amountInSubunits: {
      type: Number,
      required: true,
      min: 0,
    },
    gatewayMode: {
      type: String,
      enum: ['razorpay_test', 'demo_test'],
      default: 'demo_test',
    },
    razorpayOrderId: {
      type: String,
      required: true,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      default: '',
    },
    razorpaySignature: {
      type: String,
      default: '',
      select: false,
    },
    status: {
      type: String,
      enum: ['Created', 'Paid', 'Failed', 'Refunded'],
      default: 'Created',
      index: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    collection: 'Payments',
  }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
