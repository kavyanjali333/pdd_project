import { validationResult } from 'express-validator';
import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { encryptSensitive, maskIdentifier } from '../utils/crypto.js';
import { sendAndRecordNotification } from '../services/emailService.js';
import {
  verifyFirebaseIdToken,
  syncUserRoleClaims,
  syncUserToFirestore,
} from '../services/firebaseService.js';

function sanitizeUser(user) {
  return {
    id: user._id,
    firebaseUid: user.firebaseUid || '',
    authProvider: user.authProvider || 'local',
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    phone: user.phone,
    nationality: user.nationality,
    dateOfBirth: user.dateOfBirth,
    passportNumberMasked: user.passportNumberMasked,
    passportExpiry: user.passportExpiry,
    address: user.address,
    preferences: user.preferences || {
      emailNotifications: true,
      pushNotifications: true,
      theme: 'light',
    },
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { fullName, email, password, phone = '', nationality = '' } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'user',
      phone: phone.trim(),
      nationality: nationality.trim(),
      lastLoginAt: new Date(),
    });

    await sendAndRecordNotification({
      userId: user._id,
      email: user.email,
      title: 'Welcome to Hassle-Free Visa Assistance',
      message:
        'Your account is ready. Explore destinations, run an AI eligibility check, or start a new visa application.',
      type: 'system',
    });

    const token = signToken(user);
    return res.status(201).json({
      message: 'Registration successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'This account has been disabled by an administrator.' });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);
    return res.json({
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  return res.json({ user: sanitizeUser(req.user) });
}

export async function firebaseSession(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { idToken, fullName = '', phone = '', nationality = '' } = req.body;
    let decoded;
    try {
      decoded = await verifyFirebaseIdToken(idToken, true);
    } catch (err) {
      return res.status(err.statusCode || 401).json({
        message: err.message || 'Invalid or expired Firebase token.',
      });
    }

    const email = (decoded.email || '').toLowerCase().trim();
    if (!email) {
      return res.status(400).json({ message: 'Firebase account must include a verified email address.' });
    }

    let user = await User.findOne({
      $or: [{ firebaseUid: decoded.uid }, { email }],
    });

    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      const derivedName =
        String(fullName || decoded.name || email.split('@')[0] || 'Visa Applicant').trim();
      user = await User.create({
        fullName: derivedName.length >= 2 ? derivedName.slice(0, 100) : 'Visa Applicant',
        email,
        passwordHash: '!firebase-managed!',
        role: 'user', // Never trust role supplied by frontend/client
        firebaseUid: decoded.uid,
        authProvider: 'firebase',
        phone: String(phone || '').trim(),
        nationality: String(nationality || '').trim(),
        lastLoginAt: new Date(),
      });
    } else {
      if (!user.isActive) {
        return res.status(403).json({ message: 'This account has been disabled by an administrator.' });
      }
      user.firebaseUid = decoded.uid;
      if (!user.authProvider || user.authProvider === 'local') {
        user.authProvider = 'hybrid';
      }
      if (fullName && fullName.trim().length >= 2 && user.fullName === email.split('@')[0]) {
        user.fullName = fullName.trim();
      }
      if (phone && !user.phone) user.phone = String(phone).trim();
      if (nationality && !user.nationality) user.nationality = String(nationality).trim();
      user.lastLoginAt = new Date();
      await user.save();
    }

    await syncUserRoleClaims(user.firebaseUid, user.role);
    await syncUserToFirestore(user);

    if (isNewUser) {
      await sendAndRecordNotification({
        userId: user._id,
        email: user.email,
        title: 'Welcome to Hassle-Free Visa Assistance',
        message:
          'Your account is ready across Web and Android. Explore destinations, verify documents, or start a new visa application.',
        type: 'system',
        dedupeKey: `welcome:${user._id}`,
      });
    }

    const token = signToken(user);
    return res.status(isNewUser ? 201 : 200).json({
      message: isNewUser ? 'Registration successful.' : 'Login successful.',
      token,
      user: sanitizeUser(user),
      isNewUser,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const {
      fullName,
      phone,
      nationality,
      dateOfBirth,
      passportNumber,
      passportExpiry,
      address,
      preferences,
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (fullName !== undefined && fullName.trim().length >= 2) user.fullName = fullName.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (nationality !== undefined) user.nationality = nationality.trim();
    if (address !== undefined) user.address = address.trim();
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : null;
    if (passportExpiry !== undefined) user.passportExpiry = passportExpiry ? new Date(passportExpiry) : null;
    if (preferences && typeof preferences === 'object') {
      user.preferences = {
        emailNotifications:
          typeof preferences.emailNotifications === 'boolean'
            ? preferences.emailNotifications
            : user.preferences?.emailNotifications !== false,
        pushNotifications:
          typeof preferences.pushNotifications === 'boolean'
            ? preferences.pushNotifications
            : user.preferences?.pushNotifications !== false,
        theme:
          preferences.theme === 'dark' || preferences.theme === 'light'
            ? preferences.theme
            : user.preferences?.theme || 'light',
      };
    }

    if (passportNumber && passportNumber.trim() && !passportNumber.includes('*')) {
      const cleanPassport = passportNumber.trim().toUpperCase();
      user.passportNumberMasked = maskIdentifier(cleanPassport);
      user.passportNumberEncrypted = encryptSensitive(cleanPassport);
    }

    await user.save();
    await syncUserToFirestore(user);

    return res.json({
      message: 'Profile updated successfully.',
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res
        .status(400)
        .json({ message: 'Current password and a new password (min 8 characters) are required.' });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();
    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}
