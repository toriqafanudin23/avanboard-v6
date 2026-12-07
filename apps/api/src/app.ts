import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Env } from './config/env';
import type { Db } from './db/index';
import type { Logger } from './lib/logger';
import { errorHandler, notFound } from './middleware/errors';
import { noStore } from './middleware/noStore';
import { originGuard } from './middleware/originGuard';
import { requestId } from './middleware/requestId';
import { requestLog } from './middleware/requestLog';
import { authRouter } from './modules/auth/auth.routes';
import { healthRouter } from './modules/health/health.routes';
import { jobsRouter } from './modules/jobs/jobs.routes';
import type { Mailer } from './modules/mail/mailer';

export interface Deps {
  env: Env;
  db: Db;
  mailer: Mailer;
  logger: Logger;
  /** Jam; hanya untuk tes. Bawaan: waktu sekarang. */
  now?: () => Date;
}

/** Susunan middleware (rencana 9.2). Tidak ada keadaan di memori; tidak ada CORS (satu asal). */
export function createApp(deps: Deps): Express {
  const { env, db, logger } = deps;
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY_HOPS);

  app.use(requestId);
  app.use(requestLog(logger));
  app.use(helmet());
  app.use(noStore);
  app.use(express.json({ limit: '256kb' }));
  app.use(
    originGuard({
      appOrigin: new URL(env.appUrl).origin,
      exemptPrefixes: ['/api/jobs/'], // dilindungi CRON_SECRET
    }),
  );

  const api = express.Router();
  api.use(healthRouter(db));
  api.use('/auth', authRouter(deps));
  api.use('/jobs', jobsRouter(deps));
  app.use('/api', api);

  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
