import { Router } from 'express';
import { getReports } from '../controllers/reportController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/httpError.js';

const router = Router();
router.get('/', requireAuth, asyncHandler(getReports));

export default router;
