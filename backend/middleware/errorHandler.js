import { HttpError } from '../utils/httpError.js';

export function notFound(_req, _res, next) {
  next(new HttpError(404, 'The requested resource was not found.'));
}

export function errorHandler(error, _req, res, _next) {
  if (error?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'A record with those details already exists.', code: 'DUPLICATE' });
  }
  if (error?.code === 'ER_ROW_IS_REFERENCED_2' || error?.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({
      error: 'This category is being used by transactions or budgets and cannot be deleted.',
      code: 'RECORD_IN_USE',
    });
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message, ...(error.code && { code: error.code }) });
  }
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body contains invalid JSON.' });
  }
  console.error(error);
  return res.status(500).json({ error: 'An unexpected server error occurred.' });
}
