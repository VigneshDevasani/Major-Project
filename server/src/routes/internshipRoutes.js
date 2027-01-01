import { Router } from 'express';
import {
  getInternships,
  getInternshipById,
} from '../controllers/internshipController.js';
import {
  createInternship,
  updateInternship,
  deleteInternship,
} from '../controllers/adminController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { validateRequest } from '../validators/authValidator.js';
import {
  createInternshipValidation,
  updateInternshipValidation,
} from '../validators/internshipValidator.js';

const router = Router();

// Public routes
router.get('/', getInternships);
router.get('/:id', getInternshipById);

// Protected Admin CRUD routes
router.post(
  '/',
  protect,
  adminOnly,
  createInternshipValidation,
  validateRequest,
  createInternship
);
router.put(
  '/:id',
  protect,
  adminOnly,
  updateInternshipValidation,
  validateRequest,
  updateInternship
);
router.delete('/:id', protect, adminOnly, deleteInternship);

export default router;
