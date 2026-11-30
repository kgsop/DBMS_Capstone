import './env.js';
import mysql from 'mysql2/promise';

const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
  charset: 'utf8mb4',
});

export async function verifyDatabase() {
  const [rows] = await pool.query('SELECT VERSION() AS version, DATABASE() AS database_name');
  if (rows[0]?.database_name !== 'personal_finance_db') {
    throw new Error('DB_NAME must be personal_finance_db.');
  }
  console.log(`Connected to ${rows[0].database_name} (MySQL ${rows[0].version}).`);
}
