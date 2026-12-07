import { parseEnv, type Env } from '../config/env';
import { createDb, type Db } from '../db/index';
import { createLogger } from '../lib/logger';
import { createApp } from '../app';
import type { Mailer, MailMessage } from '../modules/mail/mailer';

export const TEST_CRON_SECRET = 'cron-secret-for-tests-1234';

export function testEnv(overrides: Record<string, string | undefined> = {}): Env {
  return parseEnv({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://u:p@127.0.0.1:1/db', // port tertutup: tidak pernah tersambung
    AUTH_PEPPER: 'p'.repeat(32),
    CRON_SECRET: TEST_CRON_SECRET,
    APP_URL: 'http://localhost:3000',
    ...overrides,
  });
}

export class FakeMailer implements Mailer {
  sent: MailMessage[] = [];
  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }
}

export function testApp(overrides: Record<string, string | undefined> = {}, now?: () => Date) {
  const env = testEnv(overrides);
  const db: Db = createDb(env);
  const mailer = new FakeMailer();
  const logger = createLogger(env);
  return { app: createApp({ env, db, mailer, logger, now }), db, mailer, env };
}
