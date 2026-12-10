import nodemailer from 'nodemailer';
import env from '../config/env.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import {
  syncNotificationToFirestore,
  sendPushNotificationToUser,
} from './firebaseService.js';

let transporter = null;

function isSmtpConfigured() {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
}

function getTransporter() {
  if (!isSmtpConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  const smtp = getTransporter();
  if (!smtp) {
    console.info(`[Email Demo Mode] To: ${to} | Subject: ${subject}`);
    return { status: 'demo_logged', mode: 'demo' };
  }

  try {
    await smtp.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
      html,
    });
    return { status: 'sent', mode: 'smtp' };
  } catch (err) {
    console.error(`[Email Delivery Failed] ${err.message}`);
    return { status: 'failed', mode: 'smtp', error: err.message };
  }
}

export async function sendAndRecordNotification({
  userId,
  email,
  title,
  message,
  type = 'system',
  relatedApplication = null,
  dedupeKey = '',
}) {
  const cleanDedupeKey = String(dedupeKey || '').trim();
  if (cleanDedupeKey) {
    const recentCutoff = new Date(Date.now() - 60 * 1000);
    const existing = await Notification.findOne({
      user: userId,
      dedupeKey: cleanDedupeKey,
      createdAt: { $gte: recentCutoff },
    });
    if (existing) {
      return existing;
    }
  }

  const user = await User.findById(userId).lean();
  const targetEmail = email || user?.email || '';
  const allowEmail = user?.preferences?.emailNotifications !== false;

  let emailDeliveryStatus = 'skipped';
  if (targetEmail && allowEmail) {
    const emailResult = await sendEmail({
      to: targetEmail,
      subject: `[Hassle-Free Visa] ${title}`,
      text: `${title}\n\n${message}\n\nLog in to your dashboard to review details.`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #0f294a; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #0284c7;">Hassle-Free Visa Assistance</h2>
          <h3>${title}</h3>
          <p style="line-height: 1.6;">${message}</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #64748b;">
            Automated notification. Visa timelines and requirements are estimates — always confirm with official government sources.
          </p>
        </div>
      `,
    });
    emailDeliveryStatus = emailResult.status;
  }

  const notification = await Notification.create({
    user: userId,
    title,
    message,
    type,
    relatedApplication,
    emailDeliveryStatus,
    ...(cleanDedupeKey ? { dedupeKey: cleanDedupeKey } : {}),
  });

  if (user) {
    if (user.firebaseUid) {
      await syncNotificationToFirestore({
        firebaseUid: user.firebaseUid,
        notification,
      });
    }
    const pushResult = await sendPushNotificationToUser({ user, notification });
    if (pushResult?.status && pushResult.status !== notification.pushDeliveryStatus) {
      notification.pushDeliveryStatus = pushResult.status;
      await notification.save();
    }
  }

  return notification;
}

export function getEmailMode() {
  return isSmtpConfigured() ? 'smtp' : 'demo';
}
