import { body } from 'express-validator';

const VALID_WORK_MODES = ['Remote', 'Hybrid', 'On-site'];
const VALID_SOURCES = [
  'Internshala',
  'LinkedIn',
  'Indeed',
  'Wellfound',
  'Naukri',
  'Company Career Page',
];
const VALID_STATUSES = ['Active', 'Expired', 'Closed'];

export const createInternshipValidation = [
  body('id')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Internship id cannot be empty if provided')
    .isLength({ max: 60 })
    .withMessage('Internship id cannot exceed 60 characters'),

  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 2, max: 150 })
    .withMessage('Title must be between 2 and 150 characters'),

  body('company')
    .trim()
    .notEmpty()
    .withMessage('Company name is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Company name must be between 2 and 120 characters'),

  body('location')
    .trim()
    .notEmpty()
    .withMessage('Location is required'),

  body('workMode')
    .trim()
    .isIn(VALID_WORK_MODES)
    .withMessage(`Work mode must be one of: ${VALID_WORK_MODES.join(', ')}`),

  body('stipend')
    .trim()
    .notEmpty()
    .withMessage('Stipend label is required'),

  body('stipendAmount')
    .optional()
    .isNumeric()
    .withMessage('stipendAmount must be a number')
    .custom((v) => Number(v) >= 0)
    .withMessage('stipendAmount cannot be negative'),

  body('duration')
    .trim()
    .notEmpty()
    .withMessage('Duration is required'),

  body('durationMonths')
    .optional()
    .isInt({ min: 1, max: 24 })
    .withMessage('durationMonths must be an integer between 1 and 24'),

  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required'),

  body('source')
    .trim()
    .isIn(VALID_SOURCES)
    .withMessage(`Source must be one of: ${VALID_SOURCES.join(', ')}`),

  body('applicationUrl')
    .trim()
    .notEmpty()
    .withMessage('Application URL is required')
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Application URL must be a valid http or https URL'),

  body('postedDate')
    .trim()
    .notEmpty()
    .withMessage('Posted date is required'),

  body('deadline')
    .trim()
    .notEmpty()
    .withMessage('Deadline is required'),

  body('status')
    .optional()
    .isIn(VALID_STATUSES)
    .withMessage(`Status must be one of: ${VALID_STATUSES.join(', ')}`),

  body('skills').optional().isArray().withMessage('Skills must be an array'),
  body('eligibility').optional().isArray().withMessage('Eligibility must be an array'),
  body('responsibilities').optional().isArray().withMessage('Responsibilities must be an array'),
  body('benefits').optional().isArray().withMessage('Benefits must be an array'),
  body('isFeatured').optional().isBoolean().withMessage('isFeatured must be a boolean'),
];

export const updateInternshipValidation = [
  body('_id')
    .not()
    .exists()
    .withMessage('Immutable field _id cannot be modified'),

  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Title must be between 2 and 150 characters'),

  body('company')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Company name must be between 2 and 120 characters'),

  body('workMode')
    .optional()
    .trim()
    .isIn(VALID_WORK_MODES)
    .withMessage(`Work mode must be one of: ${VALID_WORK_MODES.join(', ')}`),

  body('stipendAmount')
    .optional()
    .isNumeric()
    .withMessage('stipendAmount must be a number')
    .custom((v) => Number(v) >= 0)
    .withMessage('stipendAmount cannot be negative'),

  body('durationMonths')
    .optional()
    .isInt({ min: 1, max: 24 })
    .withMessage('durationMonths must be an integer between 1 and 24'),

  body('source')
    .optional()
    .trim()
    .isIn(VALID_SOURCES)
    .withMessage(`Source must be one of: ${VALID_SOURCES.join(', ')}`),

  body('applicationUrl')
    .optional()
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Application URL must be a valid http or https URL'),

  body('status')
    .optional()
    .isIn(VALID_STATUSES)
    .withMessage(`Status must be one of: ${VALID_STATUSES.join(', ')}`),

  body('skills').optional().isArray().withMessage('Skills must be an array'),
  body('eligibility').optional().isArray().withMessage('Eligibility must be an array'),
  body('responsibilities').optional().isArray().withMessage('Responsibilities must be an array'),
  body('benefits').optional().isArray().withMessage('Benefits must be an array'),
  body('isFeatured').optional().isBoolean().withMessage('isFeatured must be a boolean'),
];
