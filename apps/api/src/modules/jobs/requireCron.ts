import type { RequestHandler } from 'express';
import { secureEqual } from '../../lib/secureCompare';
import { AppError } from '../../middleware/errors';

/** Lindungi jalur /api/jobs/* dengan `Authorization: Bearer <CRON_SECRET>`. */
export function requireCron(secret: string): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token || !secureEqual(token, secret)) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Tidak diizinkan.'));
    }
    next();
  };
}
