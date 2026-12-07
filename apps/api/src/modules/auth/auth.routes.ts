import { Router, type Request, type Response } from 'express';
import { AUTH_LIMITS, auth as schemas } from '@avanboard/shared';
import type { Deps } from '../../app';
import { pgRateLimitStore } from '../../db/rateLimitStore';
import { sha256, sha256Hex } from '../../lib/tokens';
import { AppError } from '../../middleware/errors';
import { rateLimit } from '../../middleware/rateLimit';
import { parseWith, validateBody } from '../../middleware/validate';
import {
  peekLink,
  resendCooldownLeft,
  absoluteCutoff,
  SESSION_MAX_AGE_SECONDS,
  startChallenge,
  verifyCode,
  verifyLink,
  type AuthCtx,
  type NewSession,
} from './auth.service';
import * as repo from './auth.repo';
import {
  clearCookie,
  cookieNames,
  formatChallengeCookie,
  parseChallengeCookie,
  readCookie,
  setCookie,
} from './cookies';
import { requireAuth } from './requireAuth';

const HOUR = 3600;

/** Rute /api/auth/*. Rencana 9.4 dan 11.1. */
export function authRouter(deps: Deps): Router {
  const { env, db } = deps;
  const now = deps.now ?? (() => new Date());
  const ctx: AuthCtx = { env, db, mailer: deps.mailer, now };
  const store = pgRateLimitStore(db);
  const names = cookieNames(env);
  const secure = env.NODE_ENV !== 'development';
  const needAuth = requireAuth(deps);

  const ipOf = (req: Request) => req.ip ?? 'unknown';
  const clientOf = (req: Request) => ({ ip: req.ip, userAgent: req.get('user-agent') });
  const limitByIp = (name: string, limit: number) =>
    rateLimit({ store, name, limit, windowSeconds: HOUR, keyOf: ipOf, now: () => now().getTime() });

  function startSession(res: Response, session: NewSession): void {
    setCookie(res, names.session, session.token, { maxAgeSeconds: SESSION_MAX_AGE_SECONDS, secure });
    clearCookie(res, names.challenge, secure);
  }

  const r = Router();

  // POST /auth/start { email, lang } -> 202 sama untuk email apa pun.
  r.post(
    '/start',
    limitByIp('auth:start:ip', AUTH_LIMITS.challengesPerIpPerHour),
    validateBody(schemas.startBody),
    rateLimit({
      store,
      name: 'auth:start:email',
      limit: AUTH_LIMITS.challengesPerEmailPerHour,
      windowSeconds: HOUR,
      keyOf: (req) => sha256Hex((req.body as schemas.StartBody).email),
      now: () => now().getTime(),
    }),
    async (req, res) => {
      const body = req.body as schemas.StartBody;
      const cookie = parseChallengeCookie(readCookie(req.headers.cookie, names.challenge));
      const wait = await resendCooldownLeft(ctx, cookie, body.email);
      if (wait > 0) {
        throw new AppError(429, 'RESEND_COOLDOWN', 'Tunggu sebentar sebelum meminta lagi.', {
          'Retry-After': String(wait),
        });
      }
      const challenge = await startChallenge(ctx, { email: body.email, lang: body.lang, client: clientOf(req) });
      setCookie(res, names.challenge, formatChallengeCookie(challenge), {
        maxAgeSeconds: AUTH_LIMITS.challengeTtlMinutes * 60,
        secure,
      });
      res.status(202).json({ ok: true });
    },
  );

  // POST /auth/verify-code { code }: hanya dari peramban yang meminta (cookie lc).
  r.post(
    '/verify-code',
    limitByIp('auth:code:ip', AUTH_LIMITS.verifyCodePerIpPerHour),
    validateBody(schemas.verifyCodeBody),
    async (req, res) => {
      const cookie = parseChallengeCookie(readCookie(req.headers.cookie, names.challenge));
      if (!cookie) {
        throw new AppError(400, 'NO_CHALLENGE', 'Minta kode baru dari halaman masuk.');
      }
      const { code } = req.body as schemas.VerifyCodeBody;
      const result = await verifyCode(ctx, { cookie, code, client: clientOf(req) });
      if (!result.ok) {
        res.status(401).json({ error: 'Kode salah.', code: 'INVALID_CODE', attemptsLeft: result.attemptsLeft });
        return;
      }
      startSession(res, result.session);
      res.json({ user: result.session.user });
    },
  );

  // POST /auth/peek-link { token } -> { email }. Tidak menandai terpakai.
  r.post(
    '/peek-link',
    limitByIp('auth:peek:ip', AUTH_LIMITS.peekLinkPerIpPerHour),
    validateBody(schemas.peekLinkBody),
    async (req, res) => {
      const { token } = req.body as { token: string };
      res.json({ email: await peekLink(ctx, token) });
    },
  );

  // POST /auth/verify-link { token }: boleh dari perangkat lain; sesi dibuat di perangkat ini.
  r.post(
    '/verify-link',
    limitByIp('auth:link:ip', AUTH_LIMITS.verifyLinkPerIpPerHour),
    validateBody(schemas.verifyLinkBody),
    async (req, res) => {
      const { token } = req.body as { token: string };
      const session = await verifyLink(ctx, { token, client: clientOf(req) });
      startSession(res, session);
      res.json({ user: session.user });
    },
  );

  // POST /auth/logout: idempotent; selalu hapus cookie.
  r.post('/logout', async (req, res) => {
    const token = readCookie(req.headers.cookie, names.session);
    if (token) await repo.deleteSessionByHash(db, sha256(token));
    clearCookie(res, names.session, secure);
    res.json({ ok: true });
  });

  // GET /auth/me
  r.get('/me', needAuth, (req, res) => {
    const a = req.auth!;
    res.json({
      user: { id: a.user.id, email: a.user.email, name: a.user.name, createdAt: a.user.createdAt },
    });
  });

  // GET /auth/sessions: perangkat saya
  r.get('/sessions', needAuth, async (req, res) => {
    const a = req.auth!;
    const t = now();
    const rows = await repo.listSessions(db, a.user.id, t, absoluteCutoff(t));
    res.json({
      sessions: rows.map((s) => ({
        id: s.id,
        userAgent: s.user_agent,
        ipPrefix: s.ip_prefix,
        createdAt: s.created_at,
        lastSeenAt: s.last_seen_at,
        current: s.id === a.sessionId,
      })),
    });
  });

  // DELETE /auth/sessions/:id: cabut satu sesi milik sendiri
  r.delete('/sessions/:id', needAuth, async (req, res) => {
    const a = req.auth!;
    const { id } = parseWith(schemas.sessionIdParams, req.params);
    const removed = await repo.deleteSessionById(db, a.user.id, id);
    if (!removed) throw new AppError(404, 'NOT_FOUND', 'Tidak ditemukan.');
    if (id === a.sessionId) clearCookie(res, names.session, secure);
    res.json({ ok: true });
  });

  return r;
}

