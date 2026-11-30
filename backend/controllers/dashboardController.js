import { pool } from '../config/db.js';

function monthStart(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

function monthSequence(count) {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - count + index + 1, 1));
    const key = monthStart(date);
    return { month: key.slice(0, 7), monthStart: key };
  });
}

function moneyDifference(left, right) {
  const cents = Math.round(Number(left) * 100) - Math.round(Number(right) * 100);
  return Number((cents / 100).toFixed(2));
}

export async function getDashboard(req, res) {
  const now = new Date();
  const currentMonth = monthStart(now);
  const nextMonth = monthStart(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)));
  const [incomeRows] = await pool.execute(
    'SELECT COALESCE(SUM(amount), 0) AS total FROM income WHERE user_id = ? AND income_date >= ? AND income_date < ?',
    [req.user.id, currentMonth, nextMonth],
  );
  const [expenseRows] = await pool.execute(
    'SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE user_id = ? AND expense_date >= ? AND expense_date < ?',
    [req.user.id, currentMonth, nextMonth],
  );
  const [budgetRows] = await pool.execute(
    'SELECT total_limit AS totalLimit FROM budgets WHERE user_id = ? AND month_start = ?',
    [req.user.id, currentMonth],
  );
  const income = incomeRows[0].total;
  const expenses = expenseRows[0].total;
  const monthlyBudget = budgetRows[0]?.totalLimit ?? null;

  const [recentTransactions] = await pool.execute(
    `SELECT id, type, amount, description, date, categoryName FROM (
       SELECT i.income_id AS id, 'INCOME' AS type, i.amount, i.description,
              i.income_date AS date, c.category_name AS categoryName
       FROM income i JOIN categories c ON c.category_id = i.category_id AND c.user_id = i.user_id
       WHERE i.user_id = ?
       UNION ALL
       SELECT e.expense_id AS id, 'EXPENSE' AS type, e.amount, e.description,
              e.expense_date AS date, c.category_name AS categoryName
       FROM expenses e JOIN categories c ON c.category_id = e.category_id AND c.user_id = e.user_id
       WHERE e.user_id = ?
     ) transactions ORDER BY date DESC, id DESC LIMIT 8`,
    [req.user.id, req.user.id],
  );

  const months = monthSequence(6);
  const firstMonth = months[0].monthStart;
  const [incomeTrend] = await pool.execute(
    `SELECT DATE_FORMAT(income_date, '%Y-%m') AS month, SUM(amount) AS total
     FROM income WHERE user_id = ? AND income_date >= ? AND income_date < ?
     GROUP BY DATE_FORMAT(income_date, '%Y-%m')`,
    [req.user.id, firstMonth, nextMonth],
  );
  const [expenseTrend] = await pool.execute(
    `SELECT DATE_FORMAT(expense_date, '%Y-%m') AS month, SUM(amount) AS total
     FROM expenses WHERE user_id = ? AND expense_date >= ? AND expense_date < ?
     GROUP BY DATE_FORMAT(expense_date, '%Y-%m')`,
    [req.user.id, firstMonth, nextMonth],
  );
  const incomeByMonth = new Map(incomeTrend.map((row) => [row.month, row.total]));
  const expensesByMonth = new Map(expenseTrend.map((row) => [row.month, row.total]));
  const monthlyTrend = months.map(({ month }) => ({
    month,
    income: Number(incomeByMonth.get(month) || 0),
    expenses: Number(expensesByMonth.get(month) || 0),
  }));
  const [categoryRows] = await pool.execute(
    `SELECT c.category_id AS categoryId, c.category_name AS categoryName, SUM(e.amount) AS amount
     FROM expenses e
     JOIN categories c ON c.category_id = e.category_id AND c.user_id = e.user_id
     WHERE e.user_id = ? AND e.expense_date >= ? AND e.expense_date < ?
     GROUP BY c.category_id, c.category_name ORDER BY amount DESC`,
    [req.user.id, currentMonth, nextMonth],
  );
  const categorySpend = categoryRows.map((row) => ({ ...row, amount: Number(row.amount) }));

  res.json({
    period: currentMonth.slice(0, 7),
    income,
    expenses,
    savings: moneyDifference(income, expenses),
    monthlyBudget,
    remainingBudget: monthlyBudget === null ? null : moneyDifference(monthlyBudget, expenses),
    budgetUtilization: monthlyBudget === null ? null : (expenses / monthlyBudget) * 100,
    recentTransactions,
    monthlyTrend,
    categorySpend,
  });
}
