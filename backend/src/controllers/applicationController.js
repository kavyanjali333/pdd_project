import crypto from 'crypto';
import Application from '../models/Application.js';
import Country from '../models/Country.js';
import VisaType from '../models/VisaType.js';
import Document from '../models/Document.js';
import Payment from '../models/Payment.js';
import Notification from '../models/Notification.js';
import { encryptSensitive, maskIdentifier } from '../utils/crypto.js';
import { sendAndRecordNotification } from '../services/emailService.js';

function generateReferenceNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `HFV-${year}-${suffix}`;
}

export async function getDashboardSummary(req, res, next) {
  try {
    const userId = req.user._id;
    const [applications, documents, payments, notifications] = await Promise.all([
      Application.find({ user: userId })
        .populate('country', 'name slug isoCode')
        .populate('visaType', 'title category estimatedGovernmentFeeUsd estimatedServiceFeeUsd')
        .sort({ updatedAt: -1 })
        .lean(),
      Document.find({ user: userId }).sort({ createdAt: -1 }).limit(10).lean(),
      Payment.find({ user: userId }).sort({ createdAt: -1 }).limit(10).lean(),
      Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    const totalApplications = applications.length;
    const completedApplications = applications.filter((a) => a.status === 'Completed').length;
    const pendingApplications = applications.filter(
      (a) => a.status !== 'Completed' && a.status !== 'Draft'
    ).length;
    const draftApplications = applications.filter((a) => a.status === 'Draft').length;
    const unreadNotifications = notifications.filter((n) => !n.isRead).length;

    return res.json({
      stats: {
        totalApplications,
        pendingApplications,
        completedApplications,
        draftApplications,
        unreadNotifications,
        totalDocuments: documents.length,
        totalPayments: payments.length,
      },
      recentApplications: applications.slice(0, 6),
      recentDocuments: documents,
      recentPayments: payments,
      recentNotifications: notifications,
    });
  } catch (err) {
    next(err);
  }
}

export async function listMyApplications(req, res, next) {
  try {
    const applications = await Application.find({ user: req.user._id })
      .populate('country', 'name slug isoCode officialPortalUrl')
      .populate('visaType', 'title category visaCode estimatedGovernmentFeeUsd estimatedServiceFeeUsd estimatedProcessingDaysMin estimatedProcessingDaysMax')
      .sort({ updatedAt: -1 })
      .lean();

    return res.json({ applications });
  } catch (err) {
    next(err);
  }
}

export async function getApplicationById(req, res, next) {
  try {
    const query =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, user: req.user._id };

    const application = await Application.findOne(query)
      .populate('country')
      .populate('visaType')
      .populate('user', 'fullName email phone nationality')
      .lean();

    if (!application) {
      return res.status(404).json({ message: 'Visa application not found.' });
    }

    const [documents, payments] = await Promise.all([
      Document.find({ application: application._id }).sort({ createdAt: -1 }).lean(),
      Payment.find({ application: application._id }).sort({ createdAt: -1 }).lean(),
    ]);

    return res.json({ application, documents, payments });
  } catch (err) {
    next(err);
  }
}

export async function createApplication(req, res, next) {
  try {
    const {
      countryId,
      countrySlug,
      visaCategory,
      personalInfo,
      passportDetails,
      travelDetails,
      additionalNotes = '',
      submitNow = false,
    } = req.body;

    const country = countryId
      ? await Country.findById(countryId)
      : await Country.findOne({ slug: String(countrySlug || '').toLowerCase() });

    if (!country) {
      return res.status(404).json({ message: 'Selected destination country was not found.' });
    }

    const visaType = await VisaType.findOne({ country: country._id, category: visaCategory });
    if (!visaType) {
      return res
        .status(404)
        .json({ message: `Visa category "${visaCategory}" is not configured for ${country.name}.` });
    }

    if (!personalInfo?.fullName || !passportDetails?.passportNumber || !travelDetails?.travelPurpose) {
      return res
        .status(400)
        .json({ message: 'Personal info, passport details, and travel purpose are required.' });
    }

    const arrival = new Date(travelDetails.intendedArrivalDate);
    const departure = new Date(travelDetails.intendedDepartureDate);
    if (Number.isNaN(arrival.getTime()) || Number.isNaN(departure.getTime()) || departure < arrival) {
      return res
        .status(400)
        .json({ message: 'Intended departure date must be on or after the arrival date.' });
    }

    const rawPassport = String(passportDetails.passportNumber).trim().toUpperCase();
    const referenceNumber = generateReferenceNumber();
    const initialStatus = submitNow ? 'Submitted' : 'Draft';

    const statusHistory = [
      {
        status: 'Draft',
        comment: 'Application created.',
        updatedBy: req.user._id,
        updatedByRole: 'user',
      },
    ];

    if (submitNow) {
      statusHistory.push({
        status: 'Submitted',
        comment: 'Application submitted by applicant.',
        updatedBy: req.user._id,
        updatedByRole: 'user',
      });
    }

    const application = await Application.create({
      referenceNumber,
      user: req.user._id,
      country: country._id,
      visaType: visaType._id,
      visaCategory,
      personalInfo,
      passportDetails: {
        passportNumberEncrypted: encryptSensitive(rawPassport),
        passportNumberMasked: maskIdentifier(rawPassport),
        issuingCountry: passportDetails.issuingCountry,
        issueDate: new Date(passportDetails.issueDate),
        expiryDate: new Date(passportDetails.expiryDate),
      },
      travelDetails: {
        intendedArrivalDate: arrival,
        intendedDepartureDate: departure,
        travelPurpose: travelDetails.travelPurpose,
        accommodationAddress: travelDetails.accommodationAddress || '',
        hasPriorVisas: Boolean(travelDetails.hasPriorVisas),
        priorRefusalHistory: Boolean(travelDetails.priorRefusalHistory),
        priorRefusalNotes: travelDetails.priorRefusalNotes || '',
      },
      additionalNotes,
      status: initialStatus,
      statusHistory,
      estimatedGovernmentFeeUsd: visaType.estimatedGovernmentFeeUsd,
      estimatedServiceFeeUsd: visaType.estimatedServiceFeeUsd,
      submittedAt: submitNow ? new Date() : null,
    });

    if (submitNow) {
      await sendAndRecordNotification({
        userId: req.user._id,
        email: req.user.email,
        title: `Application Submitted (${referenceNumber})`,
        message: `Your ${country.name} ${visaCategory} visa application (${referenceNumber}) has been submitted. Next step: upload supporting documents for AI OCR pre-verification.`,
        type: 'application',
        relatedApplication: application._id,
      });
    }

    const populated = await Application.findById(application._id)
      .populate('country', 'name slug isoCode officialPortalUrl')
      .populate('visaType');

    return res.status(201).json({
      message: submitNow
        ? `Application submitted successfully (${referenceNumber}).`
        : `Draft saved (${referenceNumber}).`,
      application: populated,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateApplication(req, res, next) {
  try {
    const application = await Application.findOne({ _id: req.params.id, user: req.user._id });
    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }
    if (!['Draft', 'Documents Required'].includes(application.status)) {
      return res.status(400).json({
        message: 'Only Draft or Documents Required applications can be edited directly.',
      });
    }

    const { personalInfo, passportDetails, travelDetails, additionalNotes } = req.body;
    if (personalInfo) {
      application.personalInfo = { ...application.personalInfo.toObject(), ...personalInfo };
    }
    if (passportDetails) {
      if (passportDetails.passportNumber && !passportDetails.passportNumber.includes('*')) {
        const clean = passportDetails.passportNumber.trim().toUpperCase();
        application.passportDetails.passportNumberEncrypted = encryptSensitive(clean);
        application.passportDetails.passportNumberMasked = maskIdentifier(clean);
      }
      if (passportDetails.issuingCountry) {
        application.passportDetails.issuingCountry = passportDetails.issuingCountry;
      }
      if (passportDetails.issueDate) {
        application.passportDetails.issueDate = new Date(passportDetails.issueDate);
      }
      if (passportDetails.expiryDate) {
        application.passportDetails.expiryDate = new Date(passportDetails.expiryDate);
      }
    }
    if (travelDetails) {
      application.travelDetails = { ...application.travelDetails.toObject(), ...travelDetails };
    }
    if (additionalNotes !== undefined) {
      application.additionalNotes = additionalNotes;
    }

    await application.save();
    return res.json({
      message: 'Application updated successfully.',
      application,
    });
  } catch (err) {
    next(err);
  }
}

export async function submitApplication(req, res, next) {
  try {
    const application = await Application.findOne({ _id: req.params.id, user: req.user._id }).populate(
      'country',
      'name'
    );
    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }
    if (!['Draft', 'Documents Required'].includes(application.status)) {
      return res.status(400).json({ message: `Application is already ${application.status}.` });
    }

    application.status = 'Submitted';
    application.submittedAt = application.submittedAt || new Date();
    application.statusHistory.push({
      status: 'Submitted',
      comment: req.body.comment || 'Application submitted by applicant.',
      updatedBy: req.user._id,
      updatedByRole: 'user',
    });
    await application.save();

    await sendAndRecordNotification({
      userId: req.user._id,
      email: req.user.email,
      title: `Application Submitted (${application.referenceNumber})`,
      message: `Your ${application.country?.name || ''} ${application.visaCategory} application (${application.referenceNumber}) has been submitted.`,
      type: 'application',
      relatedApplication: application._id,
    });

    return res.json({
      message: `Application ${application.referenceNumber} submitted successfully.`,
      application,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteDraftApplication(req, res, next) {
  try {
    const application = await Application.findOne({ _id: req.params.id, user: req.user._id });
    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }
    if (application.status !== 'Draft') {
      return res.status(400).json({ message: 'Only Draft applications can be deleted.' });
    }

    await Document.deleteMany({ application: application._id });
    await application.deleteOne();
    return res.json({ message: 'Draft application deleted.' });
  } catch (err) {
    next(err);
  }
}
