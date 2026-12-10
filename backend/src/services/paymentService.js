import crypto from 'crypto';
import Razorpay from 'razorpay';
import env from '../config/env.js';

const USD_TO_INR_ESTIMATE = 84;

export function isRazorpayConfigured() {
  return Boolean(env.razorpay.keyId && env.razorpay.keySecret);
}

export async function createPaymentOrder({ totalAmountUsd, receiptNumber }) {
  const amountInrSubunits = Math.max(100, Math.round(totalAmountUsd * USD_TO_INR_ESTIMATE * 100));

  if (isRazorpayConfigured()) {
    const instance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
    const order = await instance.orders.create({
      amount: amountInrSubunits,
      currency: 'INR',
      receipt: receiptNumber,
      notes: {
        purpose: 'Hassle-Free Visa Assistance Test Mode Checkout',
      },
    });
    return {
      gatewayMode: 'razorpay_test',
      razorpayOrderId: order.id,
      amountInSubunits: order.amount,
      currency: order.currency,
      razorpayKeyId: env.razorpay.keyId,
    };
  }

  return {
    gatewayMode: 'demo_test',
    razorpayOrderId: `order_demo_${crypto.randomBytes(6).toString('hex')}`,
    amountInSubunits: amountInrSubunits,
    currency: 'INR',
    razorpayKeyId: 'rzp_test_demo_mode',
  };
}

export function verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!isRazorpayConfigured()) {
    return Boolean(razorpayOrderId && razorpayPaymentId);
  }
  const generated = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  return generated === razorpaySignature;
}
