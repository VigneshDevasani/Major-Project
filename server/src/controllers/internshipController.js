import mongoose from 'mongoose';
import Internship from '../models/Internship.js';

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 10;

// Allowlist for safe sorting fields and directions
const SORT_ALLOWLIST = {
  latest: { postedDate: -1, _id: 1 },
  oldest: { postedDate: 1, _id: 1 },
  highestStipend: { stipendAmount: -1, postedDate: -1 },
  'highest-stipend': { stipendAmount: -1, postedDate: -1 },
  lowestStipend: { stipendAmount: 1, postedDate: -1 },
  'lowest-stipend': { stipendAmount: 1, postedDate: -1 },
};

// Escape special regex characters so user input like "C++" or "AI/ML" never breaks MongoDB $regex
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Get internships with search, filters, sorting, and pagination
 * @route   GET /api/internships
 * @access  Public
 */
export const getInternships = async (req, res) => {
  try {
    const {
      q,
      location,
      category,
      workMode,
      stipendMin,
      duration,
      experienceLevel,
      source,
      sortBy = 'latest',
      page = '1',
      limit = String(DEFAULT_LIMIT),
    } = req.query;

    const filter = {};

    // 1. Keyword search across title, company, description, skills, and category
    if (typeof q === 'string' && q.trim()) {
      const searchRegex = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [
        { title: searchRegex },
        { company: searchRegex },
        { description: searchRegex },
        { skills: searchRegex },
        { category: searchRegex },
      ];
    }

    // 2. Location filter (matches city name or Remote workMode)
    if (
      typeof location === 'string' &&
      location.trim() &&
      location !== 'all' &&
      location !== 'All Locations'
    ) {
      const cleanLocation = location.trim();
      if (cleanLocation.toLowerCase() === 'remote') {
        filter.workMode = 'Remote';
      } else {
        const cityPart = cleanLocation.split(',')[0].trim();
        filter.location = new RegExp(escapeRegex(cityPart), 'i');
      }
    }

    // 3. Category filter
    if (
      typeof category === 'string' &&
      category.trim() &&
      category !== 'all' &&
      category !== 'All Categories'
    ) {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
    }

    // 4. Work Mode filter
    if (
      typeof workMode === 'string' &&
      workMode.trim() &&
      workMode !== 'all' &&
      workMode !== 'All Modes'
    ) {
      filter.workMode = new RegExp(`^${escapeRegex(workMode.trim())}$`, 'i');
    }

    // 5. Minimum Stipend filter
    if (stipendMin !== undefined && stipendMin !== '') {
      const parsedMin = Number(stipendMin);
      if (!Number.isNaN(parsedMin) && parsedMin > 0) {
        filter.stipendAmount = { $gte: parsedMin };
      }
    }

    // 6. Duration filter (supports frontend range labels and exact durations)
    if (
      typeof duration === 'string' &&
      duration.trim() &&
      duration !== 'all' &&
      duration !== 'All Durations'
    ) {
      const cleanDuration = duration.trim();
      if (cleanDuration === '1-2 Months') {
        filter.durationMonths = { $lte: 2 };
      } else if (cleanDuration === '3 Months') {
        filter.durationMonths = 3;
      } else if (cleanDuration === '4-5 Months') {
        filter.durationMonths = { $gte: 4, $lte: 5 };
      } else if (cleanDuration === '6 Months') {
        filter.durationMonths = 6;
      } else {
        filter.duration = new RegExp(`^${escapeRegex(cleanDuration)}$`, 'i');
      }
    }

    // 7. Experience Level filter
    if (
      typeof experienceLevel === 'string' &&
      experienceLevel.trim() &&
      experienceLevel !== 'all' &&
      experienceLevel !== 'All Levels'
    ) {
      filter.experienceLevel = new RegExp(`^${escapeRegex(experienceLevel.trim())}$`, 'i');
    }

    // 8. Source Platform filter
    if (
      typeof source === 'string' &&
      source.trim() &&
      source !== 'all' &&
      source !== 'All Sources'
    ) {
      filter.source = new RegExp(`^${escapeRegex(source.trim())}$`, 'i');
    }

    // 9. Validate pagination parameters
    const parsedPage = Number.parseInt(page, 10);
    const parsedLimit = Number.parseInt(limit, 10);

    const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const safeLimit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, MAX_LIMIT)
        : DEFAULT_LIMIT;

    const skip = (currentPage - 1) * safeLimit;

    // 10. Resolve safe sorting option from allowlist
    const sortOption = SORT_ALLOWLIST[sortBy] || SORT_ALLOWLIST.latest;

    // Execute count and paginated query in parallel in MongoDB
    const [total, internships] = await Promise.all([
      Internship.countDocuments(filter),
      Internship.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(safeLimit)
        .lean(),
    ]);

    const totalPages = total === 0 ? 0 : Math.ceil(total / safeLimit);

    return res.status(200).json({
      success: true,
      count: internships.length,
      total,
      page: currentPage,
      limit: safeLimit,
      totalPages,
      data: internships,
    });
  } catch (error) {
    console.error('Error fetching internships:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch internships from database',
    });
  }
};

/**
 * @desc    Get a single internship by frontend id (or MongoDB _id fallback)
 * @route   GET /api/internships/:id
 * @access  Public
 */
export const getInternshipById = async (req, res) => {
  try {
    const rawId = req.params.id;
    const cleanId = typeof rawId === 'string' ? rawId.trim() : '';

    if (!cleanId) {
      return res.status(400).json({
        success: false,
        message: 'Internship ID is required',
      });
    }

    // Primary lookup using the original frontend id field (e.g., "intern-1")
    let internship = await Internship.findOne({ id: cleanId }).lean();

    // Safe fallback if a valid MongoDB ObjectId is passed
    if (!internship && mongoose.Types.ObjectId.isValid(cleanId)) {
      internship = await Internship.findById(cleanId).lean();
    }

    if (!internship) {
      return res.status(404).json({
        success: false,
        message: `Internship with id '${cleanId}' not found`,
      });
    }

    return res.status(200).json({
      success: true,
      data: internship,
    });
  } catch (error) {
    console.error('Error fetching internship by id:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch internship details',
    });
  }
};
