import User from '../models/User.js';
import Country from '../models/Country.js';
import VisaType from '../models/VisaType.js';
import Requirement from '../models/Requirement.js';
import Application, { APPLICATION_STATUSES } from '../models/Application.js';
import Document from '../models/Document.js';
import Payment from '../models/Payment.js';
import Notification from '../models/Notification.js';
import { sendAndRecordNotification } from '../services/emailService.js';
import { syncUserRoleClaims, syncUserToFirestore } from '../services/firebaseService.js';

export async function getAdminAnalytics(_req, res, next) {
  try {
    const [
      totalUsers,
      totalApplications,
      pendingApplications,
      completedApplications,
      totalCountries,
      totalDocuments,
      paidPayments,
      statusAgg,
      countryAgg,
      monthlyAgg,
      recentApplications,
    ] = await Promise.all([
      User.countDocuments(),
      Application.countDocuments(),
      Application.countDocuments({ status: { $nin: ['Draft', 'Completed'] } }),
      Application.countDocuments({ status: 'Completed' }),
      Country.countDocuments({ isActive: true }),
      Document.countDocuments(),
      Payment.find({ status: 'Paid' }).lean(),
      Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Application.aggregate([
        { $group: { _id: '$country', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
        {
          $lookup: {
            from: 'Countries',
            localField: '_id',
            foreignField: '_id',
            as: 'countryDoc',
          },
        },
        {
          $project: {
            name: { $ifNull: [{ $arrayElemAt: ['$countryDoc.name', 0] }, 'Unknown'] },
            count: 1,
          },
        },
      ]),
      Application.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            applications: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      Application.find()
        .populate('user', 'fullName email')
        .populate('country', 'name isoCode')
        .sort({ updatedAt: -1 })
        .limit(8)
        .lean(),
    ]);

    const totalRevenueUsd = paidPayments.reduce((sum, p) => sum + (p.totalAmountUsd || 0), 0);
    const totalServiceRevenueUsd = paidPayments.reduce((sum, p) => sum + (p.serviceFeeUsd || 0), 0);

    const statusCounts = APPLICATION_STATUSES.map((status) => {
      const match = statusAgg.find((s) => s._id === status);
      return { status, count: match ? match.count : 0 };
    });

    const monthlyTrend = monthlyAgg.map((m) => ({
      label: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
      applications: m.applications,
    }));

    return res.json({
      kpis: {
        totalUsers,
        totalApplications,
        pendingApplications,
        completedApplications,
        totalCountries,
        totalDocuments,
        totalPayments: paidPayments.length,
        totalRevenueUsd: Number(totalRevenueUsd.toFixed(2)),
        totalServiceRevenueUsd: Number(totalServiceRevenueUsd.toFixed(2)),
      },
      charts: {
        byStatus: statusCounts,
        byCountry: countryAgg,
        monthlyTrend,
      },
      recentApplications,
    });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const filter = {};
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { nationality: regex }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ users });
  } catch (err) {
    next(err);
  }
}

export async function updateUserByAdmin(req, res, next) {
  try {
    const { role, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (String(user._id) === String(req.user._id) && isActive === false) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
    }
    if (role && ['user', 'admin'].includes(role)) user.role = role;
    if (typeof isActive === 'boolean') user.isActive = isActive;
    await user.save();

    if (user.firebaseUid) {
      await syncUserRoleClaims(user.firebaseUid, user.role);
      await syncUserToFirestore(user);
    }

    return res.json({ message: 'User updated.', user });
  } catch (err) {
    next(err);
  }
}

export async function listAllCountriesAdmin(_req, res, next) {
  try {
    const countries = await Country.find().sort({ name: 1 }).lean();
    return res.json({ countries });
  } catch (err) {
    next(err);
  }
}

export async function createCountryAdmin(req, res, next) {
  try {
    const country = await Country.create(req.body);
    return res.status(201).json({ message: 'Country created.', country });
  } catch (err) {
    next(err);
  }
}

export async function updateCountryAdmin(req, res, next) {
  try {
    const country = await Country.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!country) return res.status(404).json({ message: 'Country not found.' });
    return res.json({ message: 'Country updated.', country });
  } catch (err) {
    next(err);
  }
}

export async function deleteCountryAdmin(req, res, next) {
  try {
    const country = await Country.findById(req.params.id);
    if (!country) return res.status(404).json({ message: 'Country not found.' });
    await Promise.all([
      Requirement.deleteMany({ country: country._id }),
      VisaType.deleteMany({ country: country._id }),
      country.deleteOne(),
    ]);
    return res.json({ message: 'Country and linked visa configurations deleted.' });
  } catch (err) {
    next(err);
  }
}

export async function listVisaTypesAdmin(req, res, next) {
  try {
    const filter = req.query.countryId ? { country: req.query.countryId } : {};
    const visaTypes = await VisaType.find(filter)
      .populate('country', 'name slug isoCode')
      .sort({ category: 1 })
      .lean();
    return res.json({ visaTypes });
  } catch (err) {
    next(err);
  }
}

export async function createVisaTypeAdmin(req, res, next) {
  try {
    const visaType = await VisaType.create(req.body);
    return res.status(201).json({ message: 'Visa category created.', visaType });
  } catch (err) {
    next(err);
  }
}

export async function updateVisaTypeAdmin(req, res, next) {
  try {
    const visaType = await VisaType.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!visaType) return res.status(404).json({ message: 'Visa category not found.' });
    return res.json({ message: 'Visa category updated.', visaType });
  } catch (err) {
    next(err);
  }
}

export async function deleteVisaTypeAdmin(req, res, next) {
  try {
    const visaType = await VisaType.findById(req.params.id);
    if (!visaType) return res.status(404).json({ message: 'Visa category not found.' });
    await Requirement.deleteMany({ visaType: visaType._id });
    await visaType.deleteOne();
    return res.json({ message: 'Visa category deleted.' });
  } catch (err) {
    next(err);
  }
}

export async function listRequirementsAdmin(req, res, next) {
  try {
    const filter = {};
    if (req.query.countryId) filter.country = req.query.countryId;
    if (req.query.visaTypeId) filter.visaType = req.query.visaTypeId;
    const requirements = await Requirement.find(filter)
      .populate('country', 'name slug')
      .populate('visaType', 'title category')
      .lean();
    return res.json({ requirements });
  } catch (err) {
    next(err);
  }
}

export async function createRequirementAdmin(req, res, next) {
  try {
    const requirement = await Requirement.create(req.body);
    return res.status(201).json({ message: 'Document requirement added.', requirement });
  } catch (err) {
    next(err);
  }
}

export async function updateRequirementAdmin(req, res, next) {
  try {
    const requirement = await Requirement.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!requirement) return res.status(404).json({ message: 'Requirement not found.' });
    return res.json({ message: 'Requirement updated.', requirement });
  } catch (err) {
    next(err);
  }
}

export async function deleteRequirementAdmin(req, res, next) {
  try {
    const requirement = await Requirement.findByIdAndDelete(req.params.id);
    if (!requirement) return res.status(404).json({ message: 'Requirement not found.' });
    return res.json({ message: 'Requirement deleted.' });
  } catch (err) {
    next(err);
  }
}

export async function listApplicationsAdmin(req, res, next) {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }
    if (req.query.search) {
      const regex = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { referenceNumber: regex },
        { 'personalInfo.fullName': regex },
        { 'personalInfo.email': regex },
      ];
    }

    const applications = await Application.find(filter)
      .populate('user', 'fullName email')
      .populate('country', 'name slug isoCode')
      .populate('visaType', 'title category')
      .sort({ updatedAt: -1 })
      .lean();

    return res.json({ applications });
  } catch (err) {
    next(err);
  }
}

export async function updateApplicationStatusAdmin(req, res, next) {
  try {
    const { status, comment = '' } = req.body;
    if (!APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid application status value.' });
    }

    const application = await Application.findById(req.params.id)
      .populate('user', 'fullName email')
      .populate('country', 'name');
    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    application.status = status;
    if (status === 'Completed') {
      application.completedAt = new Date();
    }
    application.statusHistory.push({
      status,
      comment: comment || `Status updated to ${status} by administrator.`,
      updatedBy: req.user._id,
      updatedByRole: 'admin',
    });
    await application.save();

    if (application.user) {
      await sendAndRecordNotification({
        userId: application.user._id,
        email: application.user.email,
        title: `Application ${application.referenceNumber}: ${status}`,
        message: `Your ${application.country?.name || ''} ${application.visaCategory} visa application is now "${status}". ${comment ? `Note: ${comment}` : ''}`,
        type: 'application',
        relatedApplication: application._id,
      });
    }

    return res.json({
      message: `Application status updated to ${status}.`,
      application,
    });
  } catch (err) {
    next(err);
  }
}

export async function reviewDocumentAdmin(req, res, next) {
  try {
    const { verificationStatus, adminReviewNote = '' } = req.body;
    const valid = ['Pending', 'Verified', 'Needs Correction', 'Missing Information'];
    if (!valid.includes(verificationStatus)) {
      return res.status(400).json({ message: 'Invalid verification status.' });
    }

    const doc = await Document.findByIdAndUpdate(
      req.params.id,
      { verificationStatus, adminReviewNote },
      { new: true }
    ).populate('user', 'email');

    if (!doc) return res.status(404).json({ message: 'Document not found.' });

    if (doc.user) {
      await sendAndRecordNotification({
        userId: doc.user._id,
        email: doc.user.email,
        title: `Document Review Updated: ${verificationStatus}`,
        message: `An administrator reviewed "${doc.originalName}" and marked it as ${verificationStatus}. ${adminReviewNote}`,
        type: 'document',
        relatedApplication: doc.application,
      });
    }

    return res.json({ message: 'Document review saved.', document: doc });
  } catch (err) {
    next(err);
  }
}

export async function listPaymentsAdmin(_req, res, next) {
  try {
    const payments = await Payment.find()
      .populate('user', 'fullName email')
      .populate({
        path: 'application',
        select: 'referenceNumber visaCategory country',
        populate: { path: 'country', select: 'name' },
      })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ payments });
  } catch (err) {
    next(err);
  }
}

export async function updatePaymentStatusAdmin(req, res, next) {
  try {
    const { status } = req.body;
    if (!['Created', 'Paid', 'Failed', 'Refunded'].includes(status)) {
      return res.status(400).json({ message: 'Invalid payment status.' });
    }
    const payment = await Payment.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!payment) return res.status(404).json({ message: 'Payment not found.' });

    if (status === 'Refunded') {
      await Application.findByIdAndUpdate(payment.application, { paymentStatus: 'Refunded' });
    }
    return res.json({ message: 'Payment status updated.', payment });
  } catch (err) {
    next(err);
  }
}

export async function listNotificationsAdmin(_req, res, next) {
  try {
    const notifications = await Notification.find()
      .populate('user', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return res.json({ notifications });
  } catch (err) {
    next(err);
  }
}

export async function sendNotificationAdmin(req, res, next) {
  try {
    const { userId, title, message, type = 'admin' } = req.body;
    if (!title || !message) {
      return res.status(400).json({ message: 'Title and message are required.' });
    }

    if (userId === 'all') {
      const users = await User.find({ role: 'user', isActive: true });
      const created = await Promise.all(
        users.map((u) =>
          sendAndRecordNotification({
            userId: u._id,
            email: u.email,
            title,
            message,
            type,
          })
        )
      );
      return res.status(201).json({ message: `Broadcast sent to ${created.length} users.` });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'Target user not found.' });

    const notification = await sendAndRecordNotification({
      userId: user._id,
      email: user.email,
      title,
      message,
      type,
    });
    return res.status(201).json({ message: 'Notification sent.', notification });
  } catch (err) {
    next(err);
  }
}
