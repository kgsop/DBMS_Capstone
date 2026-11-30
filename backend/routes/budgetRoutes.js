import { Router } from 'express';
import {
  createBudget,
  deleteBudget,
  listBudgets,
  updateBudget,
} from '../controllers/budgetController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/httpError.js';

const router = Router();
router.use(requireAuth);
router.get('/', asyncHandler(listBudgets));
router.post('/', asyncHandler(createBudget));
router.put('/:id', asyncHandler(updateBudget));
router.delete('/:id', asyncHandler(deleteBudget));

export default router;
