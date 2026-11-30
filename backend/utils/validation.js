import { HttpError } from './httpError.js';

export function positiveId(value, label = 'ID') {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new HttpError(400, `${label} must be a positive integer.`);
  }
  return parsed;
}

export function positiveAmount(value, label = 'Amount') {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 9999999999.99) {
    throw new HttpError(400, `${label} must be greater than zero and within the supported range.`);
  }
  return Number(parsed.toFixed(2));
}

export function isoDate(value, label = 'Date') {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpError(400, `${label} must use YYYY-MM-DD format.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, `${label} is invalid.`);
  }
  return value;
}

export function optionalDate(value, label) {
  return value === undefined || value === '' ? null : isoDate(value, label);
}

export function requiredText(value, label, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new HttpError(400, `${label} is required and must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

export function optionalText(value, label, maxLength) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.trim().length > maxLength) {
    throw new HttpError(400, `${label} must be at most ${maxLength} characters.`);
  }
  return value.trim() || null;
}

export function dateRange(query) {
  const from = optionalDate(query.from, 'Start date');
  const to = optionalDate(query.to, 'End date');
  if (from && to && from > to) {
    throw new HttpError(400, 'Start date must be on or before end date.');
  }
  return { from, to };
}
