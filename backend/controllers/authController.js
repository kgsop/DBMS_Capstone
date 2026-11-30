import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { HttpError } from '../utils/httpError.js';
import { requiredText } from '../utils/validation.js';

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

function setSession(res, userId) {
  const token = jwt.sign({}, process.env.JWT_SECRET, { subject: String(userId), expiresIn: '7d' });
  res.cookie('finance_session', token, cookieOptions());
}

const defaultCategories = [
  ['Salary', 'INCOME'], ['Freelance', 'INCOME'], ['Investments', 'INCOME'],
  ['Other income', 'INCOME'], ['Food & Dining', 'EXPENSE'], ['Transport', 'EXPENSE'],
  ['Housing', 'EXPENSE'], ['Utilities', 'EXPENSE'], ['Healthcare', 'EXPENSE'],
  ['Shopping', 'EXPENSE'], ['Entertainment', 'EXPENSE'], ['Education', 'EXPENSE'],
  ['Personal care', 'EXPENSE'], ['Other expense', 'EXPENSE'],
];

export async function register(req, res) {
  const fullName = requiredText(req.body.fullName, 'Full name', 100);
  const email = requiredText(req.body.email, 'Email', 150).toLowerCase();
  const password = req.body.password;
  const currencyCode = (req.body.currencyCode || 'INR').toString().toUpperCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (typeof password !== 'string' || password.length < 10 || password.length > 72) {
    throw new HttpError(400, 'Password must be between 10 and 72 characters.');
  }
  if (!/^[A-Z]{3}$/.test(currencyCode)) throw new HttpError(400, 'Currency must be a three-letter code.');

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await connection.execute(
      'INSERT INTO users (full_name, email, password_hash, currency_code) VALUES (?, ?, ?, ?)',
      [fullName, email, passwordHash, currencyCode],
    );
    const values = defaultCategories.map(([name, type]) => [result.insertId, name, type]);
    await connection.query(
      'INSERT INTO categories (user_id, category_name, category_type) VALUES ?',
      [values],
    );
    await connection.commit();
    setSession(res, result.insertId);
    res.status(201).json({
      user: { userId: result.insertId, fullName, email, currencyCode },
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function login(req, res) {
  const email = requiredText(req.body.email, 'Email', 150).toLowerCase();
  if (typeof req.body.password !== 'string' || !req.body.password) {
    throw new HttpError(400, 'Password is required.');
  }
  const [rows] = await pool.execute(
    'SELECT user_id, full_name, email, password_hash, currency_code FROM users WHERE email = ? LIMIT 1',
    [email],
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  setSession(res, user.user_id);
  res.json({
    user: {
      userId: user.user_id,
      fullName: user.full_name,
      email: user.email,
      currencyCode: user.currency_code,
    },
  });
}

export async function logout(_req, res) {
  res.clearCookie('finance_session', { ...cookieOptions(), maxAge: undefined });
  res.status(204).end();
}

export async function currentUser(req, res) {
  const [rows] = await pool.execute(
    'SELECT user_id AS userId, full_name AS fullName, email, currency_code AS currencyCode, created_at AS createdAt FROM users WHERE user_id = ?',
    [req.user.id],
  );
  if (!rows[0]) throw new HttpError(401, 'Your account is no longer available.');
  res.json({ user: rows[0] });
}

export async function updateProfile(req, res) {
  const fullName = requiredText(req.body.fullName, 'Full name', 100);
  const currencyCode = (req.body.currencyCode || '').toString().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currencyCode)) throw new HttpError(400, 'Currency must be a three-letter code.');
  await pool.execute(
    'UPDATE users SET full_name = ?, currency_code = ? WHERE user_id = ?',
    [fullName, currencyCode, req.user.id],
  );
  const [rows] = await pool.execute(
    'SELECT user_id AS userId, full_name AS fullName, email, currency_code AS currencyCode, created_at AS createdAt FROM users WHERE user_id = ?',
    [req.user.id],
  );
  res.json({ user: rows[0] });
}
