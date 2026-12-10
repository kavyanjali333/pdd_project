import crypto from 'crypto';
import Application from '../models/Application.js';
import Payment from '../models/Payment.js';
import { createPaymentOrder, verifyRazorpaySignature } from '../services/paymentService.js';
import { sendAndRecordNotification } from '../services/emailService.js';

function generateReceiptNumber() {
  const year = new Date().getFullYear();
  return `RCP-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function listMyPayments(req, res, next) {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate({
        path: 'application',
        select: 'referenceNumber visaCategory status country',
        populate: { path: 'country', select: 'name slug isoCode' },
      })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ payments });
  } catch (err) {
    next(err);
  }
}

export async function createPaymentOrderHandler(req, res, next) {
  try {
    const { applicationId, includeGovernmentFeeEstimate = true } = req.body;
    const application = await Application.findOne({
      _id: applicationId,
      user: req.user._id,
    }).populate('country', 'name');

    if (!application) {
      return res.status(404).json({ message: 'Visa application not found.' });
    }
    if (application.paymentStatus === 'Paid') {
      return res.status(400).json({ message: 'This application has already been paid.' });
    }

    const govFee = includeGovernmentFeeEstimate ? application.estimatedGovernmentFeeUsd : 0;
    const serviceFee = application.estimatedServiceFeeUsd;
    const totalAmountUsd = Number((govFee + serviceFee).toFixed(2));
    const receiptNumber = generateReceiptNumber();

    const order = await createPaymentOrder({
      totalAmountUsd,
      receiptNumber,
    });

    const payment = await Payment.create({
      receiptNumber,
      user: req.user._id,
      application: application._id,
      currency: order.currency,
      estimatedGovernmentFeeUsd: govFee,
      serviceFeeUsd: serviceFee,
      totalAmountUsd,
      amountInSubunits: order.amountInSubunits,
      gatewayMode: order.gatewayMode,
      razorpayOrderId: order.razorpayOrderId,
      status: 'Created',
      notes: `${application.country?.name || ''} ${application.visaCategory} Visa Assistance`,
    });

    application.paymentStatus = 'Pending';
    await application.save();

    return res.status(201).json({
      payment,
      checkoutConfig: {
        razorpayKeyId: order.razorpayKeyId,
        razorpayOrderId: order.razorpayOrderId,
        amountInSubunits: order.amountInSubunits,
        currency: order.currency,
        gatewayMode: order.gatewayMode,
        prefill: {
          name: req.user.fullName,
          email: req.user.email,
          contact: req.user.phone || '',
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyPaymentHandler(req, res, next) {
  try {
    const { paymentId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    const payment = await Payment.findOne({
      _id: paymentId,
      user: req.user._id,
    });
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found.' });
    }

    const isValid = verifyRazorpaySignature({
      razorpayOrderId: razorpayOrderId || payment.razorpayOrderId,
      razorpayPaymentId: razorpayPaymentId || `pay_demo_${crypto.randomBytes(5).toString('hex')}`,
      razorpaySignature: razorpaySignature || 'demo_signature',
    });

    if (!isValid) {
      payment.status = 'Failed';
      await payment.save();
      return res.status(400).json({ message: 'Payment signature verification failed.' });
    }

    payment.status = 'Paid';
    payment.razorpayPaymentId =
      razorpayPaymentId || `pay_demo_${crypto.randomBytes(5).toString('hex')}`;
    payment.razorpaySignature = razorpaySignature || '';
    payment.paidAt = new Date();
    await payment.save();

    const application = await Application.findById(payment.application).populate('country', 'name');
    if (application) {
      application.paymentStatus = 'Paid';
      if (application.status === 'Draft') {
        application.status = 'Submitted';
        application.submittedAt = new Date();
        application.statusHistory.push({
          status: 'Submitted',
          comment: `Payment completed (${payment.receiptNumber}). Application submitted.`,
          updatedBy: req.user._id,
          updatedByRole: 'user',
        });
      }
      await application.save();
    }

    await sendAndRecordNotification({
      userId: req.user._id,
      email: req.user.email,
      title: `Payment Receipt ${payment.receiptNumber}`,
      message: `Your payment of $${payment.totalAmountUsd} USD (Est. Govt Fee: $${payment.estimatedGovernmentFeeUsd} + Service Fee: $${payment.serviceFeeUsd}) was recorded in ${payment.gatewayMode === 'demo_test' ? 'Demo Test Mode' : 'Razorpay Test Mode'}.`,
      type: 'payment',
      relatedApplication: payment.application,
    });

    return res.json({
      message: 'Payment verified and receipt generated.',
      payment,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPaymentReceipt(req, res, next) {
  try {
    const query =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, user: req.user._id };

    const payment = await Payment.findOne(query)
      .populate('user', 'fullName email phone')
      .populate({
        path: 'application',
        select: 'referenceNumber visaCategory status country',
        populate: { path: 'country', select: 'name slug isoCode' },
      })
      .lean();

    if (!payment) {
      return res.status(404).json({ message: 'Receipt not found.' });
    }
    return res.json({ receipt: payment });
  } catch (err) {
    next(err);
  }
}
