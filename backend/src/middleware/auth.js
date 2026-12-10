import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import { getFirebaseAuth, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';

export function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

async function resolveUserFromToken(token) {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.id);
    return { user, expired: false };
  } catch (jwtErr) {
    if (isFirebaseAdminConfigured()) {
      const fbAuth = getFirebaseAuth();
      if (fbAuth) {
        try {
          const fbDecoded = await fbAuth.verifyIdToken(token);
          const email = fbDecoded.email ? fbDecoded.email.toLowerCase().trim() : '';
          const query = email
            ? { $or: [{ firebaseUid: fbDecoded.uid }, { email }] }
            : { firebaseUid: fbDecoded.uid };
          const user = await User.findOne(query);
          if (user && !user.firebaseUid) {
            user.firebaseUid = fbDecoded.uid;
            user.authProvider =
              user.passwordHash && !user.passwordHash.startsWith('!') ? 'hybrid' : 'firebase';
            await user.save();
          }
          return { user, expired: false };
        } catch (fbErr) {
          if (fbErr.code === 'auth/id-token-expired') {
            return { user: null, expired: true };
          }
        }
      }
    }
    return {
      user: null,
      expired: jwtErr.name === 'TokenExpiredError',
    };
  }
}

export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: 'Invalid authentication token.' });
    }

    const { user, expired } = await resolveUserFromToken(token);
    if (expired) {
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }
    if (!user) {
      return res.status(401).json({ message: 'Account not found or invalid token.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact support.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const { user } = await resolveUserFromToken(token);
      if (user && user.isActive) {
        req.user = user;
      }
    }
  } catch {
    // Ignore optional auth failures
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied. Insufficient permissions.' });
    }
    next();
  };
}
