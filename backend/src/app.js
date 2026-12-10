import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import env from './config/env.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { getEmailMode } from './services/emailService.js';
import { isRazorpayConfigured } from './services/paymentService.js';
import { getFirebaseAdminStatus } from './config/firebaseAdmin.js';

import authRoutes from './routes/authRoutes.js';
import countryRoutes from './routes/countryRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import eligibilityRoutes from './routes/eligibilityRoutes.js';
import chatbotRoutes from './routes/chatbotRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();

// Trust the first reverse proxy hop (Render, Railway, Fly, Nginx) for accurate rate limiting & client IP
app.set('trust proxy', 1);

app.use(helmet());
const allowedOrigins = env.clientUrl.split(',').map((s) => s.trim().replace(/\/+$/, ''));

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(cleanOrigin)) return callback(null, true);
      if (!env.isProd && /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i.test(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'hassle-free-visa-backend',
    integrations: {
      aiChatbotMode:
        env.ai.provider !== 'demo' && (env.ai.geminiApiKey || env.ai.openaiApiKey)
          ? env.ai.provider
          : 'demo_kb',
      paymentMode: isRazorpayConfigured() ? 'razorpay_test' : 'demo_test',
      emailMode: getEmailMode(),
      storageDriver: env.storageDriver,
      firebase: getFirebaseAdminStatus(),
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/countries', countryRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/eligibility', eligibilityRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
