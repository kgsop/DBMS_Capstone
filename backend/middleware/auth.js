import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/httpError.js';

export function requireAuth(req, _res, next) {
  const token = req.cookies?.finance_session;
  if (!token) return next(new HttpError(401, 'Please sign in to continue.', 'AUTH_REQUIRED'));

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: Number(payload.sub) };
    if (!Number.isSafeInteger(req.user.id) || req.user.id <= 0) {
      throw new Error('Invalid user identifier.');
    }
    return next();
  } catch {
    return next(new HttpError(401, 'Your session has expired. Please sign in again.', 'AUTH_REQUIRED'));
  }
}
