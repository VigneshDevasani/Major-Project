import { Router } from 'express';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { getAdminStats } from '../controllers/adminController.js';

const router = Router();

router.use(protect, adminOnly);

router.get('/stats', getAdminStats);

export default router;
