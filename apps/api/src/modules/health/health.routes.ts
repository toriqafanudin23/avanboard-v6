import { Router } from 'express';
import { sql } from 'kysely';
import type { Db } from '../../db/index';

export function healthRouter(db: Db): Router {
  const r = Router();
  r.get('/healthz', (_req, res) => {
    res.json({ ok: true });
  });
  r.get('/readyz', async (_req, res) => {
    try {
      await sql`select 1`.execute(db);
      res.json({ ok: true });
    } catch {
      res.status(503).json({ error: 'Basis data belum siap.', code: 'NOT_READY' });
    }
  });
  return r;
}
