import mongoose from 'mongoose';
import User from '../models/User.js';
import Internship from '../models/Internship.js';
import { sanitizeUser } from '../utils/tokenUtils.js';

const MAX_SKILLS = 50;
const MAX_SKILL_LENGTH = 50;

const normalizeSkills = (rawSkills) => {
  const seen = new Set();
  const result = [];

  for (const item of rawSkills) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (trimmed.length > MAX_SKILL_LENGTH) {
      throw Object.assign(
        new Error(`Each skill must be at most ${MAX_SKILL_LENGTH} characters`),
        { statusCode: 400 }
      );
    }

    const lower = trimmed.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      result.push(trimmed);
    }
  }

  if (result.length > MAX_SKILLS) {
    throw Object.assign(
      new Error(`You can store at most ${MAX_SKILLS} skills`),
      { statusCode: 400 }
    );
  }

  return result;
};

const findInternshipByAnyId = async (rawId) => {
  const cleanId = typeof rawId === 'string' ? rawId.trim() : '';
  if (!cleanId) return null;

  let internship = await Internship.findOne({ id: cleanId });
  if (!internship && mongoose.Types.ObjectId.isValid(cleanId)) {
    internship = await Internship.findById(cleanId);
  }
  return internship;
};

/**
 * @desc    Get authenticated student profile
 * @route   GET /api/users/profile
 * @access  Private
 */
export const getProfile = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
};

/**
 * @desc    Update authenticated student profile (allowlisted fields only)
 * @route   PUT /api/users/profile
 * @access  Private
 */
export const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'bio', 'location', 'avatar', 'college', 'educationLevel'];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] =
          typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: sanitizeUser(updatedUser),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Replace authenticated student's skills array
 * @route   PUT /api/users/skills
 * @access  Private
 */
export const replaceSkills = async (req, res, next) => {
  try {
    const cleanSkills = normalizeSkills(req.body.skills || []);

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { skills: cleanSkills } },
      { new: true, runValidators: true }
    ).select('-password');

    return res.status(200).json({
      success: true,
      message: 'Skills updated successfully',
      skills: updatedUser.skills,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Add one or more skills without duplicates
 * @route   POST /api/users/skills
 * @access  Private
 */
export const addSkills = async (req, res, next) => {
  try {
    const incoming = Array.isArray(req.body.skills)
      ? req.body.skills
      : [req.body.skill];

    const existing = Array.isArray(req.user.skills) ? req.user.skills : [];
    const mergedSkills = normalizeSkills([...existing, ...incoming]);

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { skills: mergedSkills } },
      { new: true, runValidators: true }
    ).select('-password');

    return res.status(200).json({
      success: true,
      message: 'Skills added successfully',
      skills: updatedUser.skills,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Remove a skill from authenticated student's profile
 * @route   DELETE /api/users/skills/:skill
 * @access  Private
 */
export const removeSkill = async (req, res, next) => {
  try {
    const targetSkill = decodeURIComponent(req.params.skill || '').trim().toLowerCase();
    if (!targetSkill) {
      return res.status(400).json({
        success: false,
        message: 'Skill parameter is required',
      });
    }

    const existing = Array.isArray(req.user.skills) ? req.user.skills : [];
    const filtered = existing.filter((s) => s.toLowerCase() !== targetSkill);

    if (filtered.length === existing.length) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found in profile',
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { skills: filtered } },
      { new: true, runValidators: true }
    ).select('-password');

    return res.status(200).json({
      success: true,
      message: 'Skill removed successfully',
      skills: updatedUser.skills,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all internships bookmarked by the authenticated user
 * @route   GET /api/users/bookmarks
 * @access  Private
 */
export const getBookmarks = async (req, res, next) => {
  try {
    const parsedPage = Number.parseInt(req.query.page || '1', 10);
    const parsedLimit = Number.parseInt(req.query.limit || '20', 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 50) : 20;

    const userWithBookmarks = await User.findById(req.user._id)
      .select('bookmarks')
      .populate('bookmarks');

    // Filter out null references if an internship was deleted
    const validBookmarks = (userWithBookmarks?.bookmarks || []).filter(Boolean);
    const total = validBookmarks.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const paginated = validBookmarks.slice(startIndex, startIndex + limit);

    return res.status(200).json({
      success: true,
      count: paginated.length,
      total,
      page,
      limit,
      totalPages,
      data: paginated,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Bookmark an internship for the authenticated user
 * @route   POST /api/users/bookmarks/:internshipId
 * @access  Private
 */
export const addBookmark = async (req, res, next) => {
  try {
    const internship = await findInternshipByAnyId(req.params.internshipId);
    if (!internship) {
      return res.status(404).json({
        success: false,
        message: 'Internship not found',
      });
    }

    const currentBookmarks = (req.user.bookmarks || []).map((b) => b.toString());
    const targetIdStr = internship._id.toString();

    if (currentBookmarks.includes(targetIdStr)) {
      return res.status(409).json({
        success: false,
        message: 'Internship is already bookmarked',
      });
    }

    await User.findByIdAndUpdate(
      req.user._id,
      { $addToSet: { bookmarks: internship._id } },
      { new: true }
    );

    return res.status(201).json({
      success: true,
      message: 'Internship bookmarked successfully',
      internshipId: internship.id,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Remove a bookmark for the authenticated user
 * @route   DELETE /api/users/bookmarks/:internshipId
 * @access  Private
 */
export const removeBookmark = async (req, res, next) => {
  try {
    const rawId = req.params.internshipId?.trim();
    const internship = await findInternshipByAnyId(rawId);

    const targetObjectId = internship
      ? internship._id
      : mongoose.Types.ObjectId.isValid(rawId)
        ? rawId
        : null;

    if (!targetObjectId) {
      return res.status(404).json({
        success: false,
        message: 'Bookmark not found',
      });
    }

    const currentBookmarks = (req.user.bookmarks || []).map((b) => b.toString());
    if (!currentBookmarks.includes(targetObjectId.toString())) {
      return res.status(404).json({
        success: false,
        message: 'Bookmark not found',
      });
    }

    await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { bookmarks: targetObjectId } },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Bookmark removed successfully',
      internshipId: internship?.id || rawId,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Check if the authenticated user has bookmarked a specific internship
 * @route   GET /api/users/bookmarks/check/:internshipId
 * @access  Private
 */
export const checkBookmark = async (req, res, next) => {
  try {
    const internship = await findInternshipByAnyId(req.params.internshipId);
    if (!internship) {
      return res.status(404).json({
        success: false,
        message: 'Internship not found',
      });
    }

    const isBookmarked = (req.user.bookmarks || []).some(
      (b) => b.toString() === internship._id.toString()
    );

    return res.status(200).json({
      success: true,
      internshipId: internship.id,
      isBookmarked,
    });
  } catch (error) {
    return next(error);
  }
};
