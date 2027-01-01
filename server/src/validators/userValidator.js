import { body, param } from 'express-validator';

export const updateProfileValidation = [
  body('role')
    .not()
    .exists()
    .withMessage('Role cannot be modified through the profile endpoint'),

  body('email')
    .not()
    .exists()
    .withMessage('Email cannot be changed through the profile endpoint'),

  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty')
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),

  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Bio cannot exceed 500 characters'),

  body('location')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Location cannot exceed 120 characters'),

  body('avatar')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Avatar URL cannot exceed 500 characters')
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Avatar must be a valid http or https URL'),

  body('college')
    .optional()
    .trim()
    .isLength({ max: 150 })
    .withMessage('College name cannot exceed 150 characters'),

  body('educationLevel')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Education level cannot exceed 120 characters'),
];

export const replaceSkillsValidation = [
  body('skills')
    .isArray({ max: 50 })
    .withMessage('Skills must be an array with at most 50 items'),

  body('skills.*')
    .isString()
    .withMessage('Each skill must be a string')
    .trim()
    .isLength({ max: 50 })
    .withMessage('Each skill must be at most 50 characters'),
];

export const addSkillsValidation = [
  body().custom((value) => {
    const hasSkillsArray = Array.isArray(value?.skills);
    const hasSingleSkill = typeof value?.skill === 'string';
    if (!hasSkillsArray && !hasSingleSkill) {
      throw new Error('Provide either a "skills" array or a "skill" string');
    }
    if (hasSkillsArray && value.skills.length > 50) {
      throw new Error('Cannot add more than 50 skills at once');
    }
    return true;
  }),
];

export const internshipIdParamValidation = [
  param('internshipId')
    .trim()
    .notEmpty()
    .withMessage('Internship ID is required'),
];
