import { Router } from 'express';
import type { Deps } from '../../app';
import { deleteOldRateLimits } from '../../db/rateLimitStore';
import { absoluteCutoff } from '../auth/auth.service';
import { deleteExpiredAuth } from '../auth/auth.repo';
import { requireCron } from './requireCron';

const DAY_MS = 86_400_000;

/**
 * Jalur internal, semuanya butuh CRON_SECRET.
 *  - POST /cleanup   : pembersihan harian (juga menjaga DB tetap aktif)
 *  - GET  /diag      : IP, header proxy, region (uji pratinjau Fase 0)
 *  - POST /smtp-test : kirim email uji ke akun SMTP sendiri (uji Fase 0)
 */
export function jobsRouter({ env, db, mailer, logger }: Deps): Router {
  const r = Router();
  r.use(requireCron(env.CRON_SECRET));

  r.post('/cleanup', async (_req, res) => {
    const rateLimitsDeleted = await deleteOldRateLimits(db, new Date(Date.now() - 2 * DAY_MS));
    const now = new Date();
    const { challengesDeleted, sessionsDeleted } = await deleteExpiredAuth(db, now, absoluteCutoff(now));
    logger.info({ rateLimitsDeleted, challengesDeleted, sessionsDeleted }, 'cleanup selesai');
    res.json({ ok: true, rateLimitsDeleted, challengesDeleted, sessionsDeleted });
  });

  r.get('/diag', (req, res) => {
    res.json({
      ip: req.ip,
      xForwardedFor: req.headers['x-forwarded-for'] ?? null,
      xRealIp: req.headers['x-real-ip'] ?? null,
      host: req.headers.host ?? null,
      region: process.env.VERCEL_REGION ?? null,
      node: process.version,
      appUrl: env.appUrl,
    });
  });

  r.post('/smtp-test', async (_req, res) => {
    const to = env.SMTP_USER ?? env.SMTP_FROM;
    if (!to) {
      res.status(400).json({ error: 'SMTP_USER belum diisi.', code: 'NO_SMTP_USER' });
      return;
    }
    await mailer.send({
      to,
      subject: 'Uji email Avanboard',
      text: 'Jika Anda membaca ini, pengiriman email dari fungsi Vercel berhasil.',
    });
    res.json({ ok: true });
  });

  return r;
}
