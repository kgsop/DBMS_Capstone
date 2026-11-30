import { pool } from '../config/db.js';
import { HttpError } from '../utils/httpError.js';
import { positiveId, requiredText } from '../utils/validation.js';

const categoryTypes = ['INCOME', 'EXPENSE'];

function categoryInput(body) {
  const categoryName = requiredText(body.name, 'Category name', 80);
  const categoryType = (body.type || '').toString().toUpperCase();
  if (!categoryTypes.includes(categoryType)) throw new HttpError(400, 'Category type must be INCOME or EXPENSE.');
  return { categoryName, categoryType };
}

export async function listCategories(req, res) {
  const type = req.query.type?.toString().toUpperCase();
  if (type && !categoryTypes.includes(type)) throw new HttpError(400, 'Category type must be INCOME or EXPENSE.');
  const parameters = [req.user.id];
  const filter = type ? ' AND category_type = ?' : '';
  if (type) parameters.push(type);
  const [categories] = await pool.execute(
    `SELECT category_id AS categoryId, category_name AS name, category_type AS type, created_at AS createdAt
     FROM categories WHERE user_id = ?${filter} ORDER BY category_type, category_name`,
    parameters,
  );
  res.json({ categories });
}

export async function createCategory(req, res) {
  const { categoryName, categoryType } = categoryInput(req.body);
  const [result] = await pool.execute(
    'INSERT INTO categories (user_id, category_name, category_type) VALUES (?, ?, ?)',
    [req.user.id, categoryName, categoryType],
  );
  res.status(201).json({ categoryId: result.insertId });
}

export async function updateCategory(req, res) {
  const id = positiveId(req.params.id, 'Category');
  const { categoryName, categoryType } = categoryInput(req.body);
  const [existing] = await pool.execute(
    'SELECT category_type FROM categories WHERE category_id = ? AND user_id = ?',
    [id, req.user.id],
  );
  if (!existing.length) throw new HttpError(404, 'Category not found.');

  if (existing[0].category_type !== categoryType) {
    const [income] = await pool.execute(
      'SELECT 1 FROM income WHERE user_id = ? AND category_id = ? LIMIT 1',
      [req.user.id, id],
    );
    const [expenses] = await pool.execute(
      'SELECT 1 FROM expenses WHERE user_id = ? AND category_id = ? LIMIT 1',
      [req.user.id, id],
    );
    const [budgetCategories] = await pool.execute(
      'SELECT 1 FROM budget_categories WHERE user_id = ? AND category_id = ? LIMIT 1',
      [req.user.id, id],
    );
    if (income.length || expenses.length || budgetCategories.length) {
      throw new HttpError(409, 'A category with existing transactions or budget limits cannot change type.');
    }
  }

  await pool.execute(
    'UPDATE categories SET category_name = ?, category_type = ? WHERE category_id = ? AND user_id = ?',
    [categoryName, categoryType, id, req.user.id],
  );
  res.json({ message: 'Category updated.' });
}

export async function deleteCategory(req, res) {
  const id = positiveId(req.params.id, 'Category');
  const [result] = await pool.execute(
    'DELETE FROM categories WHERE category_id = ? AND user_id = ?',
    [id, req.user.id],
  );
  if (!result.affectedRows) throw new HttpError(404, 'Category not found.');
  res.status(204).end();
}
