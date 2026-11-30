import { Router } from 'express';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from '../controllers/transactionController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/httpError.js';

const router = Router();
router.use(requireAuth);
const setType = (type) => (req, _res, next) => {
  req.params.type = type;
  next();
};

router.get('/income', setType('income'), asyncHandler(listTransactions));
router.post('/income', setType('income'), asyncHandler(createTransaction));
router.put('/income/:id', setType('income'), asyncHandler(updateTransaction));
router.delete('/income/:id', setType('income'), asyncHandler(deleteTransaction));
router.get('/expenses', setType('expenses'), asyncHandler(listTransactions));
router.post('/expenses', setType('expenses'), asyncHandler(createTransaction));
router.put('/expenses/:id', setType('expenses'), asyncHandler(updateTransaction));
router.delete('/expenses/:id', setType('expenses'), asyncHandler(deleteTransaction));

export default router;
