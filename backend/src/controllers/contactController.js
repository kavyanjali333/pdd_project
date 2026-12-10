import { validationResult } from 'express-validator';
import User from '../models/User.js';
import { sendEmail, sendAndRecordNotification } from '../services/emailService.js';

export async function submitContactInquiry(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { name, email, subject, message } = req.body;

    const admins = await User.find({ role: 'admin', isActive: true }).limit(3);
    for (const admin of admins) {
      await sendAndRecordNotification({
        userId: admin._id,
        email: admin.email,
        title: `Contact Inquiry: ${subject}`,
        message: `From ${name} (${email}): ${message}`,
        type: 'system',
      });
    }

    const ack = await sendEmail({
      to: email,
      subject: `We received your inquiry: ${subject}`,
      text: `Hello ${name},\n\nThank you for contacting Hassle-Free Visa Assistance. Our support team has received your inquiry and will reply shortly.\n\nSummary:\n${message}`,
    });

    return res.status(201).json({
      message: 'Your inquiry has been submitted. Our visa support team will respond shortly.',
      deliveryMode: ack.mode,
    });
  } catch (err) {
    next(err);
  }
}
