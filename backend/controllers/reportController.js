import { pool } from '../config/db.js';
import { dateRange } from '../utils/validation.js';

function moneyDifference(left, right) {
  const cents = Math.round(Number(left) * 100) - Math.round(Number(right) * 100);
  return Number((cents / 100).toFixed(2));
}

export async function getReports(req, res) {
  const now = new Date();
  const defaultFrom = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-01`;
  const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  const defaultTo = endDate.toISOString().slice(0, 10);
  const range = dateRange({
    from: req.query.from || defaultFrom,
    to: req.query.to || defaultTo,
  });
  const incomeConditions = ['user_id = ?', 'income_date >= ?', 'income_date <= ?'];
  const expenseConditions = ['user_id = ?', 'expense_date >= ?', 'expense_date <= ?'];
  const params = [req.user.id, range.from, range.to];
  const [[incomeByMonth], [expensesByMonth], [categorySpending], [totals]] = await Promise.all([
    pool.execute(
      `SELECT DATE_FORMAT(income_date, '%Y-%m') AS month, SUM(amount) AS total
       FROM income WHERE ${incomeConditions.join(' AND ')}
       GROUP BY DATE_FORMAT(income_date, '%Y-%m') ORDER BY month`,
      params,
    ),
    pool.execute(
      `SELECT DATE_FORMAT(expense_date, '%Y-%m') AS month, SUM(amount) AS total
       FROM expenses WHERE ${expenseConditions.join(' AND ')}
       GROUP BY DATE_FORMAT(expense_date, '%Y-%m') ORDER BY month`,
      params,
    ),
    pool.execute(
      `SELECT c.category_id AS categoryId, c.category_name AS categoryName, SUM(e.amount) AS total
       FROM expenses e JOIN categories c ON c.category_id = e.category_id AND c.user_id = e.user_id
       WHERE e.user_id = ? AND e.expense_date >= ? AND e.expense_date <= ?
       GROUP BY c.category_id, c.category_name ORDER BY total DESC`,
      params,
    ),
    pool.execute(
      `SELECT
         (SELECT COALESCE(SUM(amount), 0) FROM income WHERE user_id = ? AND income_date >= ? AND income_date <= ?) AS income,
         (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE user_id = ? AND expense_date >= ? AND expense_date <= ?) AS expenses`,
      [...params, ...params],
    ),
  ]);
  const monthMap = new Map();
  for (const row of incomeByMonth) monthMap.set(row.month, { month: row.month, income: row.total, expenses: 0 });
  for (const row of expensesByMonth) {
    const entry = monthMap.get(row.month) || { month: row.month, income: 0, expenses: 0 };
    entry.expenses = row.total;
    monthMap.set(row.month, entry);
  }
  const monthly = [...monthMap.values()].sort((a, b) => a.month.localeCompare(b.month))
    .map((row) => ({
      ...row,
      income: Number(row.income),
      expenses: Number(row.expenses),
      savings: moneyDifference(row.income, row.expenses),
    }));
  const categoryReport = categorySpending.map((row) => ({ ...row, total: Number(row.total) }));
  res.json({
    dateRange: range,
    totals: {
      income: totals[0].income,
      expenses: totals[0].expenses,
      savings: moneyDifference(totals[0].income, totals[0].expenses),
    },
    monthly,
    categorySpending: categoryReport,
  });
}
