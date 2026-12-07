// Titik masuk Vercel: ekspor `app` sebagai bawaan. `listen` hanya ada di dev.ts.
import { createApp } from './app';
import { loadEnv } from './config/env';
import { createDb } from './db/index';
import { createLogger } from './lib/logger';
import { createMailer } from './modules/mail/mailer';

const env = loadEnv();
const logger = createLogger(env);

const app = createApp({ env, db: createDb(env), mailer: createMailer(env, logger), logger });

export default app;
