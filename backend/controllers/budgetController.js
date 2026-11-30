import { pool } from '../config/db.js';
import { HttpError } from '../utils/httpError.js';
import { isoDate, positiveAmount, positiveId } from '../utils/validation.js';

function budgetInput(body) {
  const monthStart = isoDate(body.monthStart, 'Budget month');
  if (!monthStart.endsWith('-01')) throw new HttpError(400, 'Budget month must be the first day of a month.');
  const totalLimit = positiveAmount(body.totalLimit, 'Total limit');
  if (!Array.isArray(body.categoryLimits)) throw new HttpError(400, 'Category limits must be a list.');
  const seen = new Set();
  const categoryLimits = body.categoryLimits.map((entry) => {
    const categoryId = positiveId(entry.categoryId, 'Category');
    if (seen.has(categoryId)) throw new HttpError(400, 'Each category can only have one limit per budget.');
    seen.add(categoryId);
    return { categoryId, limit: positiveAmount(entry.limit, 'Category limit') };
  });
  return { monthStart, totalLimit, categoryLimits };
}

async function replaceCategoryLimits(connection, userId, budgetId, categoryLimits) {
  if (categoryLimits.length) {
    const ids = categoryLimits.map((entry) => entry.categoryId);
    const placeholders = ids.map(() => '?').join(', ');
    const [categories] = await connection.execute(
      `SELECT category_id FROM categories
       WHERE user_id = ? AND category_type = 'EXPENSE' AND category_id IN (${placeholders})`,
      [userId, ...ids],
    );
    if (categories.length !== ids.length) {
      throw new HttpError(400, 'Every budget category must be an EXPENSE category belonging to your account.');
    }
  }
  await connection.execute(
    'DELETE FROM budget_categories WHERE user_id = ? AND budget_id = ?',
    [userId, budgetId],
  );
  if (categoryLimits.length) {
    const rows = categoryLimits.map(({ categoryId, limit }) => [userId, budgetId, categoryId, limit]);
    await connection.query(
      'INSERT INTO budget_categories (user_id, budget_id, category_id, category_limit) VALUES ?',
      [rows],
    );
  }
}

export async function listBudgets(req, res) {
  const [rows] = await pool.execute(
    `SELECT b.budget_id AS budgetId, b.month_start AS monthStart, b.total_limit AS totalLimit,
            COALESCE((
              SELECT SUM(e.amount) FROM expenses e
              WHERE e.user_id = b.user_id
                AND e.expense_date >= b.month_start
                AND e.expense_date < DATE_ADD(b.month_start, INTERVAL 1 MONTH)
            ), 0) AS totalSpent,
            bc.category_id AS categoryId, c.category_name AS categoryName,
            bc.category_limit AS categoryLimit,
            COALESCE((
              SELECT SUM(e2.amount) FROM expenses e2
              WHERE e2.user_id = b.user_id AND e2.category_id = bc.category_id
                AND e2.expense_date >= b.month_start
                AND e2.expense_date < DATE_ADD(b.month_start, INTERVAL 1 MONTH)
            ), 0) AS categorySpent
     FROM budgets b
     LEFT JOIN budget_categories bc ON bc.budget_id = b.budget_id AND bc.user_id = b.user_id
     LEFT JOIN categories c ON c.category_id = bc.category_id AND c.user_id = bc.user_id
     WHERE b.user_id = ?
     ORDER BY b.month_start DESC, b.budget_id DESC`,
    [req.user.id],
  );
  const byId = new Map();
  for (const row of rows) {
    if (!byId.has(row.budgetId)) {
      byId.set(row.budgetId, {
        budgetId: row.budgetId,
        monthStart: row.monthStart,
        totalLimit: row.totalLimit,
        totalSpent: row.totalSpent,
        categoryLimits: [],
      });
    }
    if (row.categoryId !== null) {
      byId.get(row.budgetId).categoryLimits.push({
        categoryId: row.categoryId,
        categoryName: row.categoryName,
        limit: row.categoryLimit,
        spent: row.categorySpent,
      });
    }
  }
  res.json({ budgets: [...byId.values()] });
}

export async function createBudget(req, res) {
  const data = budgetInput(req.body);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      'INSERT INTO budgets (user_id, month_start, total_limit) VALUES (?, ?, ?)',
      [req.user.id, data.monthStart, data.totalLimit],
    );
    await replaceCategoryLimits(connection, req.user.id, result.insertId, data.categoryLimits);
    await connection.commit();
    res.status(201).json({ budgetId: result.insertId });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateBudget(req, res) {
  const id = positiveId(req.params.id, 'Budget');
  const data = budgetInput(req.body);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute(
      'SELECT budget_id FROM budgets WHERE budget_id = ? AND user_id = ? FOR UPDATE',
      [id, req.user.id],
    );
    if (!existing.length) throw new HttpError(404, 'Budget not found.');
    await connection.execute(
      'UPDATE budgets SET month_start = ?, total_limit = ? WHERE budget_id = ? AND user_id = ?',
      [data.monthStart, data.totalLimit, id, req.user.id],
    );
    await replaceCategoryLimits(connection, req.user.id, id, data.categoryLimits);
    await connection.commit();
    res.json({ message: 'Budget updated.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteBudget(req, res) {
  const id = positiveId(req.params.id, 'Budget');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute(
      'SELECT budget_id FROM budgets WHERE budget_id = ? AND user_id = ? FOR UPDATE',
      [id, req.user.id],
    );
    if (!existing.length) throw new HttpError(404, 'Budget not found.');
    await connection.execute(
      'DELETE FROM budget_categories WHERE budget_id = ? AND user_id = ?',
      [id, req.user.id],
    );
    await connection.execute(
      'DELETE FROM budgets WHERE budget_id = ? AND user_id = ?',
      [id, req.user.id],
    );
    await connection.commit();
    res.status(204).end();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
