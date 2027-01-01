import mongoose from 'mongoose';
import Internship from '../models/Internship.js';
import User from '../models/User.js';

const ALLOWED_INTERNSHIP_FIELDS = [
  'title',
  'company',
  'companyLogo',
  'companyColor',
  'location',
  'workMode',
  'stipend',
  'stipendAmount',
  'duration',
  'durationMonths',
  'skills',
  'category',
  'experienceLevel',
  'description',
  'eligibility',
  'responsibilities',
  'benefits',
  'source',
  'applicationUrl',
  'postedDate',
  'deadline',
  'status',
  'isFeatured',
];

const findInternshipByParam = async (rawId) => {
  const cleanId = typeof rawId === 'string' ? rawId.trim() : '';
  if (!cleanId) return null;

  let internship = await Internship.findOne({ id: cleanId });
  if (!internship && mongoose.Types.ObjectId.isValid(cleanId)) {
    internship = await Internship.findById(cleanId);
  }
  return internship;
};

/**
 * @desc    Create a new internship listing (Admin only)
 * @route   POST /api/internships
 * @access  Private/Admin
 */
export const createInternship = async (req, res, next) => {
  try {
    const customId = req.body.id?.trim();
    const generatedId = `intern-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const finalId = customId || generatedId;

    const existing = await Internship.findOne({ id: finalId });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Internship with id '${finalId}' already exists`,
      });
    }

    const payload = { id: finalId };
    for (const field of ALLOWED_INTERNSHIP_FIELDS) {
      if (req.body[field] !== undefined) {
        payload[field] = req.body[field];
      }
    }

    const created = await Internship.create(payload);

    return res.status(201).json({
      success: true,
      message: 'Internship created successfully',
      data: created,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update an existing internship listing (Admin only)
 * @route   PUT /api/internships/:id
 * @access  Private/Admin
 */
export const updateInternship = async (req, res, next) => {
  try {
    const existing = await findInternshipByParam(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Internship '${req.params.id}' not found`,
      });
    }

    // Only apply allowlisted mutable fields (protects _id, id, createdAt, updatedAt)
    const updates = {};
    for (const field of ALLOWED_INTERNSHIP_FIELDS) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update',
      });
    }

    const updated = await Internship.findByIdAndUpdate(
      existing._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Internship updated successfully',
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete an internship listing and clean up user bookmarks (Admin only)
 * @route   DELETE /api/internships/:id
 * @access  Private/Admin
 */
export const deleteInternship = async (req, res, next) => {
  try {
    const existing = await findInternshipByParam(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Internship '${req.params.id}' not found`,
      });
    }

    await Internship.findByIdAndDelete(existing._id);

    // Clean up any user bookmarks referencing this deleted internship
    await User.updateMany(
      { bookmarks: existing._id },
      { $pull: { bookmarks: existing._id } }
    );

    return res.status(200).json({
      success: true,
      message: 'Internship deleted successfully',
      id: existing.id,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get admin dashboard statistics via MongoDB aggregations (Admin only)
 * @route   GET /api/admin/stats
 * @access  Private/Admin
 */
export const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalInternships,
      activeInternships,
      totalStudents,
      totalAdmins,
      totalUsers,
      byCategory,
      byWorkMode,
      recentInternships,
    ] = await Promise.all([
      Internship.countDocuments(),
      Internship.countDocuments({ status: 'Active' }),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments(),
      Internship.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $project: { _id: 0, category: '$_id', count: 1 } },
        { $sort: { count: -1 } },
      ]),
      Internship.aggregate([
        { $group: { _id: '$workMode', count: { $sum: 1 } } },
        { $project: { _id: 0, workMode: '$_id', count: 1 } },
        { $sort: { count: -1 } },
      ]),
      Internship.find()
        .sort({ postedDate: -1, createdAt: -1 })
        .limit(5)
        .select('id title company category workMode stipend postedDate status')
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalInternships,
        activeInternships,
        expiredInternships: totalInternships - activeInternships,
        totalStudents,
        totalAdmins,
        totalUsers,
        byCategory,
        byWorkMode,
        recentInternships,
      },
    });
  } catch (error) {
    return next(error);
  }
};
