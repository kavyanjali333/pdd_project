import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { validateProductionEnv } from '../src/config/env.js';
import { ensureSeedData } from '../src/seed/seedData.js';
import User from '../src/models/User.js';
import Document from '../src/models/Document.js';
import DeviceToken from '../src/models/DeviceToken.js';
import Notification from '../src/models/Notification.js';
import { sendAndRecordNotification } from '../src/services/emailService.js';
import { getCloudinarySignedDownloadUrl } from '../src/services/storageService.js';
import app from '../src/app.js';

let mongod;
let userToken;
let adminToken;
let createdAppId;

describe('Hassle-Free Visa Assistance Backend API', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri());
    await ensureSeedData({ force: true });
  });

  after(async () => {
    await disconnectDB();
    if (mongod) await mongod.stop();
  });

  it('GET /api/health returns service status and modes', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.ok(res.body.integrations);
  });

  it('POST /api/auth/register creates a new applicant user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Test Traveler',
      email: 'traveler@example.com',
      password: 'Password123!',
      nationality: 'India',
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.role, 'user');
    userToken = res.body.token;
  });

  it('POST /api/auth/login authenticates seeded admin', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@hasslefreevisa.local',
      password: 'AdminVisa@123',
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.role, 'admin');
    adminToken = res.body.token;
  });

  it('GET /api/countries searches and compares seeded destinations', async () => {
    const listRes = await request(app).get('/api/countries?search=Germany');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.countries.length, 1);
    assert.equal(listRes.body.countries[0].slug, 'germany');

    const cmpRes = await request(app).get('/api/countries/compare?slugs=usa,uk,canada&category=Tourist');
    assert.equal(cmpRes.status, 200);
    assert.equal(cmpRes.body.compared.length, 3);
  });

  it('POST /api/applications creates Draft and submits it with reference number', async () => {
    const draftRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        countrySlug: 'japan',
        visaCategory: 'Tourist',
        personalInfo: {
          fullName: 'Test Traveler',
          email: 'traveler@example.com',
          phone: '+91-9999999999',
          dateOfBirth: '1996-05-10',
          nationality: 'India',
          residentialAddress: '100 Main St, Bengaluru',
        },
        passportDetails: {
          passportNumber: 'P9876543',
          issuingCountry: 'India',
          issueDate: '2021-01-01',
          expiryDate: '2031-01-01',
        },
        travelDetails: {
          intendedArrivalDate: '2027-05-01',
          intendedDepartureDate: '2027-05-12',
          travelPurpose: 'Sightseeing in Tokyo and Osaka',
        },
        submitNow: false,
      });

    assert.equal(draftRes.status, 201);
    assert.equal(draftRes.body.application.status, 'Draft');
    assert.match(draftRes.body.application.referenceNumber, /^HFV-\d{4}-/);
    assert.equal(draftRes.body.application.passportDetails.passportNumberMasked, 'P9****43');
    createdAppId = draftRes.body.application._id;

    const submitRes = await request(app)
      .post(`/api/applications/${createdAppId}/submit`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({});
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.body.application.status, 'Submitted');
  });

  it('POST /api/documents/upload validates PDF upload and records verification status', async () => {
    const samplePdf = Buffer.from(
      '%PDF-1.4\n(NATIONAL BANK STATEMENT ACCOUNT BALANCE USD 5000)\n' + ' '.repeat(1200) + '\n%%EOF'
    );
    const res = await request(app)
      .post('/api/documents/upload')
      .set('Authorization', `Bearer ${userToken}`)
      .field('documentType', 'bank_statement')
      .field('applicationId', createdAppId)
      .attach('file', samplePdf, { filename: 'statement.pdf', contentType: 'application/pdf' });

    assert.equal(res.status, 201);
    assert.ok(res.body.document._id);
    assert.ok(['Verified', 'Needs Correction', 'Missing Information'].includes(res.body.document.verificationStatus));
  });

  it('POST /api/eligibility/assess returns transparent readiness score & disclaimer', async () => {
    const res = await request(app).post('/api/eligibility/assess').send({
      nationality: 'India',
      destinationSlug: 'germany',
      visaCategory: 'Student',
      passportValidityMonths: 18,
      financialCoverage: 'strong',
      employmentOrStudyStatus: 'student',
      hasConfirmedAdmissionOrOffer: true,
      hasHealthInsurance: true,
    });
    assert.equal(res.status, 200);
    assert.ok(res.body.assessment.readinessScore >= 80);
    assert.match(res.body.assessment.disclaimer, /not an approval prediction/i);
  });

  it('POST /api/chatbot/message returns structured visa guidance in Demo KB mode', async () => {
    const res = await request(app).post('/api/chatbot/message').send({
      message: 'What documents do I need for Germany Student visa?',
      sessionId: 'test-sess-1',
    });
    assert.equal(res.status, 200);
    assert.match(res.body.reply, /Germany/i);
    assert.equal(res.body.mode, 'demo_kb');
  });

  it('Payments create-order and verify generate receipt without storing card details', async () => {
    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ applicationId: createdAppId, includeGovernmentFeeEstimate: true });

    assert.equal(orderRes.status, 201);
    assert.ok(orderRes.body.payment.receiptNumber);

    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        paymentId: orderRes.body.payment._id,
        razorpayOrderId: orderRes.body.checkoutConfig.razorpayOrderId,
      });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.payment.status, 'Paid');
  });

  it('Admin RBAC blocks normal users and allows admin status updates & analytics', async () => {
    const forbidden = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(forbidden.status, 403);

    const statusRes = await request(app)
      .patch(`/api/admin/applications/${createdAppId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Processing', comment: 'All documents reviewed.' });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.application.status, 'Processing');

    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(analyticsRes.status, 200);
    assert.ok(analyticsRes.body.kpis.totalApplications >= 1);
  });

  it('Production security validation rejects weak secrets and skips demo accounts when includeDemoUsers=false', async () => {
    assert.throws(
      () =>
        validateProductionEnv({
          nodeEnv: 'production',
          mongodbUri: 'mongodb+srv://cluster.example/db',
          jwtSecret: 'dev-only-jwt-secret-change-in-production',
          encryptionKey: 'dev-only-32-char-encryption-key!',
          adminSeed: { email: '', password: '' },
        }),
      /Production configuration error/
    );

    await User.deleteMany({ email: { $in: ['admin@hasslefreevisa.local', 'demo@hasslefreevisa.local'] } });
    await ensureSeedData({ includeDemoUsers: false });
    const demoCheck = await User.findOne({ email: 'demo@hasslefreevisa.local' });
    const adminCheck = await User.findOne({ email: 'admin@hasslefreevisa.local' });
    assert.equal(demoCheck, null);
    assert.equal(adminCheck, null);

    // Production validation rejects STORAGE_DRIVER=cloudinary when credentials are missing
    assert.throws(
      () =>
        validateProductionEnv({
          nodeEnv: 'production',
          mongodbUri: 'mongodb+srv://cluster.example/db',
          jwtSecret: 'a'.repeat(40),
          encryptionKey: 'b'.repeat(40),
          storageDriver: 'cloudinary',
          cloudinary: { cloudName: '', apiKey: '', apiSecret: '' },
          adminSeed: { email: '', password: '' },
        }),
      /CLOUDINARY_CLOUD_NAME/
    );
  });

  it('Strict rate limiting headers are present on change-password and contact routes', async () => {
    const pwRes = await request(app)
      .put('/api/auth/change-password')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ currentPassword: 'wrong', newPassword: 'short' });
    assert.equal(pwRes.status, 400);
    assert.equal(pwRes.headers['ratelimit-limit'], '30');

    const contactRes = await request(app).post('/api/contact').send({
      name: 'Test Contact',
      email: 'contact@example.com',
      subject: 'Visa inquiry',
      message: 'Testing strict contact rate limit headers.',
    });
    assert.equal(contactRes.status, 201);
    assert.equal(contactRes.headers['ratelimit-limit'], '10');
  });

  it('Document download enforces owner/admin authorization and Cloudinary signed download checks config', async () => {
    const otherUserRes = await request(app).post('/api/auth/register').send({
      fullName: 'Other User',
      email: 'other@example.com',
      password: 'Password123!',
    });
    const otherToken = otherUserRes.body.token;

    const myDocs = await Document.find({}).lean();
    assert.ok(myDocs.length >= 1);
    const docId = myDocs[0]._id;

    // Non-owner non-admin must be blocked with 403
    const forbiddenDoc = await request(app)
      .get(`/api/documents/${docId}/file`)
      .set('Authorization', `Bearer ${otherToken}`);
    assert.equal(forbiddenDoc.status, 403);

    // Owner downloads securely
    const ownerDoc = await request(app)
      .get(`/api/documents/${docId}/file`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(ownerDoc.status, 200);

    // Clean up local test upload
    const delRes = await request(app)
      .delete(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(delRes.status, 200);

    assert.throws(
      () => getCloudinarySignedDownloadUrl({ storageKey: 'test/key', originalName: 'doc.pdf' }),
      /Cloudinary is not configured/
    );
  });

  it('Firebase endpoints validate input, expose haevisa-8de43 health status, register/remove device tokens, and deduplicate notifications', async () => {
    const healthRes = await request(app).get('/api/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.integrations.firebase.projectId, 'haevisa-8de43');

    const missingTokenRes = await request(app).post('/api/auth/firebase-session').send({});
    assert.equal(missingTokenRes.status, 400);

    const fbSessionRes = await request(app)
      .post('/api/auth/firebase-session')
      .send({ idToken: 'fake-firebase-id-token', role: 'admin' });
    assert.ok([401, 503].includes(fbSessionRes.status));

    const registerDeviceRes = await request(app)
      .post('/api/notifications/device-token')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        token: 'sample-fcm-device-token-123456',
        platform: 'android',
        deviceLabel: 'Pixel Test',
      });
    assert.equal(registerDeviceRes.status, 201);
    assert.equal(registerDeviceRes.body.deviceToken.platform, 'android');

    const storedTokens = await DeviceToken.find({ isActive: true }).lean();
    assert.equal(storedTokens.length, 1);

    const prefsRes = await request(app)
      .put('/api/notifications/preferences')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ emailNotifications: true, pushNotifications: false, theme: 'dark' });
    assert.equal(prefsRes.status, 200);
    assert.equal(prefsRes.body.preferences.pushNotifications, false);
    assert.equal(prefsRes.body.preferences.theme, 'dark');

    const targetUser = await User.findOne({ email: 'traveler@example.com' }).lean();
    assert.ok(targetUser);
    const n1 = await sendAndRecordNotification({
      userId: targetUser._id,
      email: targetUser.email,
      title: 'Deduped Test Alert',
      message: 'First emission',
      type: 'system',
      dedupeKey: `dedupe-check:${targetUser._id}`,
    });
    const n2 = await sendAndRecordNotification({
      userId: targetUser._id,
      email: targetUser.email,
      title: 'Deduped Test Alert',
      message: 'Duplicate emission',
      type: 'system',
      dedupeKey: `dedupe-check:${targetUser._id}`,
    });
    assert.equal(String(n1._id), String(n2._id));
    const dedupedCount = await Notification.countDocuments({
      user: targetUser._id,
      dedupeKey: `dedupe-check:${targetUser._id}`,
    });
    assert.equal(dedupedCount, 1);

    const deleteDeviceRes = await request(app)
      .delete('/api/notifications/device-token')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ token: 'sample-fcm-device-token-123456' });
    assert.equal(deleteDeviceRes.status, 200);
    const activeAfterDelete = await DeviceToken.find({ isActive: true }).lean();
    assert.equal(activeAfterDelete.length, 0);
  });
});
