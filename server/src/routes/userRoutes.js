import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../validators/authValidator.js';
import {
  updateProfileValidation,
  replaceSkillsValidation,
  addSkillsValidation,
  internshipIdParamValidation,
} from '../validators/userValidator.js';
import {
  getProfile,
  updateProfile,
  replaceSkills,
  addSkills,
  removeSkill,
  getBookmarks,
  addBookmark,
  removeBookmark,
  checkBookmark,
} from '../controllers/userController.js';

const router = Router();

// Every route in /api/users requires a valid JWT
router.use(protect);

// Student profile
router.get('/profile', getProfile);
router.put('/profile', updateProfileValidation, validateRequest, updateProfile);

// Student skills
router.put('/skills', replaceSkillsValidation, validateRequest, replaceSkills);
router.post('/skills', addSkillsValidation, validateRequest, addSkills);
router.delete('/skills/:skill', removeSkill);

// User-specific bookmarks (register /check/:internshipId before /:internshipId)
router.get('/bookmarks', getBookmarks);
router.get(
  '/bookmarks/check/:internshipId',
  internshipIdParamValidation,
  validateRequest,
  checkBookmark
);
router.post(
  '/bookmarks/:internshipId',
  internshipIdParamValidation,
  validateRequest,
  addBookmark
);
router.delete(
  '/bookmarks/:internshipId',
  internshipIdParamValidation,
  validateRequest,
  removeBookmark
);

export default router;
