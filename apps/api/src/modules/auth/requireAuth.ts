import type { RequestHandler } from 'express';
import type { Deps } from '../../app';
import { AppError } from '../../middleware/errors';
import { clearCookie, cookieNames, readCookie, setCookie } from './cookies';
import { authenticate, type AuthContext } from './auth.service';

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

/** Wajib masuk. Pasang `req.auth`; perpanjang sesi (dan cookie) bila perlu. Tanpa sesi sah -> 401. */
export function requireAuth(deps: Deps): RequestHandler {
  const names = cookieNames(deps.env);
  const secure = deps.env.NODE_ENV !== 'development';
  const now = deps.now ?? (() => new Date());
  return async (req, res, next) => {
    const token = readCookie(req.headers.cookie, names.session);
    const auth = token ? await authenticate({ env: deps.env, db: deps.db, mailer: deps.mailer, now }, token) : undefined;
    if (!token || !auth) {
      if (token) clearCookie(res, names.session, secure);
      return next(new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk dulu.'));
    }
    if (auth.renewedMaxAgeSeconds !== undefined) {
      setCookie(res, names.session, token, { maxAgeSeconds: auth.renewedMaxAgeSeconds, secure });
    }
    req.auth = auth;
    next();
  };
}
