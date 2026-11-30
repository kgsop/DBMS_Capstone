import { pool } from '../config/db.js';
import { HttpError } from '../utils/httpError.js';
import { dateRange, isoDate, optionalText, positiveAmount, positiveId } from '../utils/validation.js';

const config = {
  income: {
    table: 'income',
    id: 'income_id',
    date: 'income_date',
    categoryType: 'INCOME',
    fields: ['source', 'description'],
  },
  expenses: {
    table: 'expenses',
    id: 'expense_id',
    date: 'expense_date',
    categoryType: 'EXPENSE',
    fields: ['description', 'payment_method'],
  },
};

function getConfig(type) {
  const item = config[type];
  if (!item) throw new HttpError(404, 'Transaction type not found.');
  return item;
}

function validateBody(type, body) {
  const item = getConfig(type);
  const categoryId = positiveId(body.categoryId, 'Category');
  const amount = positiveAmount(body.amount);
  const date = isoDate(body.date, 'Transaction date');
  const description = optionalText(body.description, 'Description', 5000);
  if (type === 'income') {
    return { categoryId, amount, date, description, source: optionalText(body.source, 'Source', 150) };
  }
  const paymentMethod = (body.paymentMethod || 'UPI').toString().toUpperCase();
  if (!['CASH', 'UPI', 'CARD', 'NET_BANKING', 'OTHER'].includes(paymentMethod)) {
    throw new HttpError(400, 'Select a supported payment method.');
  }
  return { categoryId, amount, date, description, paymentMethod };
}

async function validateCategory(userId, categoryId, categoryType) {
  const [rows] = await pool.execute(
    'SELECT category_id FROM categories WHERE category_id = ? AND user_id = ? AND category_type = ?',
    [categoryId, userId, categoryType],
  );
  if (!rows.length) throw new HttpError(400, `Choose a category belonging to your account with type ${categoryType}.`);
}

export async function listTransactions(req, res) {
  const item = getConfig(req.params.type);
  const { from, to } = dateRange(req.query);
  const conditions = ['t.user_id = ?'];
  const parameters = [req.user.id];
  if (from) { conditions.push(`t.${item.date} >= ?`); parameters.push(from); }
  if (to) { conditions.push(`t.${item.date} <= ?`); parameters.push(to); }
  if (req.query.categoryId) {
    conditions.push('t.category_id = ?');
    parameters.push(positiveId(req.query.categoryId, 'Category'));
  }
  const [rows] = await pool.execute(
    `SELECT t.${item.id} AS id, t.category_id AS categoryId, c.category_name AS categoryName,
            t.amount, t.description, t.${item.date} AS date,
            ${req.params.type === 'income' ? 't.source' : 't.payment_method AS paymentMethod'},
            t.created_at AS createdAt
     FROM ${item.table} t
     INNER JOIN categories c ON c.category_id = t.category_id AND c.user_id = t.user_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY t.${item.date} DESC, t.${item.id} DESC LIMIT 500`,
    parameters,
  );
  res.json({ transactions: rows });
}

export async function createTransaction(req, res) {
  const item = getConfig(req.params.type);
  const data = validateBody(req.params.type, req.body);
  await validateCategory(req.user.id, data.categoryId, item.categoryType);
  let result;
  if (req.params.type === 'income') {
    [result] = await pool.execute(
      'INSERT INTO income (user_id, category_id, amount, source, description, income_date) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, data.categoryId, data.amount, data.source, data.description, data.date],
    );
  } else {
    [result] = await pool.execute(
      'INSERT INTO expenses (user_id, category_id, amount, description, payment_method, expense_date) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, data.categoryId, data.amount, data.description, data.paymentMethod, data.date],
    );
  }
  res.status(201).json({ id: result.insertId });
}

export async function updateTransaction(req, res) {
  const item = getConfig(req.params.type);
  const id = positiveId(req.params.id, 'Transaction');
  const data = validateBody(req.params.type, req.body);
  await validateCategory(req.user.id, data.categoryId, item.categoryType);
  const [exists] = await pool.execute(
    `SELECT ${item.id} FROM ${item.table} WHERE ${item.id} = ? AND user_id = ?`,
    [id, req.user.id],
  );
  if (!exists.length) throw new HttpError(404, 'Transaction not found.');
  if (req.params.type === 'income') {
    await pool.execute(
      'UPDATE income SET category_id = ?, amount = ?, source = ?, description = ?, income_date = ? WHERE income_id = ? AND user_id = ?',
      [data.categoryId, data.amount, data.source, data.description, data.date, id, req.user.id],
    );
  } else {
    await pool.execute(
      'UPDATE expenses SET category_id = ?, amount = ?, description = ?, payment_method = ?, expense_date = ? WHERE expense_id = ? AND user_id = ?',
      [data.categoryId, data.amount, data.description, data.paymentMethod, data.date, id, req.user.id],
    );
  }
  res.json({ message: 'Transaction updated.' });
}

export async function deleteTransaction(req, res) {
  const item = getConfig(req.params.type);
  const id = positiveId(req.params.id, 'Transaction');
  const [result] = await pool.execute(
    `DELETE FROM ${item.table} WHERE ${item.id} = ? AND user_id = ?`,
    [id, req.user.id],
  );
  if (!result.affectedRows) throw new HttpError(404, 'Transaction not found.');
  res.status(204).end();
}
