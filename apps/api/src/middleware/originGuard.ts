import type { Request, RequestHandler } from 'express';
import { AppError } from './errors';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export interface OriginGuardOptions {
  /** Origin aplikasi, mis. https://avan.example (dari APP_URL). */
  appOrigin: string;
  /** Awalan jalur yang dilindungi cara lain (mis. /api/jobs/ dengan CRON_SECRET). */
  exemptPrefixes?: string[];
}

function hostOf(req: Request): string | undefined {
  const fwd = req.headers['x-forwarded-host'];
  const raw = (Array.isArray(fwd) ? fwd[0] : fwd) ?? req.headers.host;
  return raw?.split(',')[0]?.trim().toLowerCase();
}

/**
 * Pertahanan CSRF untuk metode yang mengubah data (S6):
 * 1. Sec-Fetch-Site ada -> harus same-origin atau none.
 * 2. Kalau tidak, Origin harus sama dengan origin aplikasi atau host permintaan.
 * 3. Tanpa keduanya -> ditolak.
 */
export function originGuard(opts: OriginGuardOptions): RequestHandler {
  const exempt = opts.exemptPrefixes ?? [];
  return (req, _res, next) => {
    if (!MUTATING.has(req.method)) return next();
    if (exempt.some((p) => req.originalUrl.startsWith(p))) return next();

    const site = req.headers['sec-fetch-site'];
    if (typeof site === 'string') {
      if (site === 'same-origin' || site === 'none') return next();
      return next(new AppError(403, 'CSRF_BLOCKED', 'Permintaan lintas situs ditolak.'));
    }

    const origin = req.headers.origin;
    if (typeof origin === 'string') {
      let originUrl: URL | undefined;
      try {
        originUrl = new URL(origin);
      } catch {
        originUrl = undefined;
      }
      if (originUrl && (originUrl.origin === opts.appOrigin || originUrl.host.toLowerCase() === hostOf(req))) {
        return next();
      }
    }
    return next(new AppError(403, 'CSRF_BLOCKED', 'Permintaan lintas situs ditolak.'));
  };
}
