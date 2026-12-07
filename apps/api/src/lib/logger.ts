import { pino, type Logger } from 'pino';
import type { Env } from '../config/env';

export type { Logger };

/** Log JSON ke stdout. Tanpa data pribadi: jangan log email, kode, token, atau isi papan. */
export function createLogger(env: Pick<Env, 'LOG_LEVEL' | 'NODE_ENV'>): Logger {
  return pino({
    level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
    redact: {
      paths: ['req.headers.cookie', 'req.headers.authorization', '*.token', '*.code', '*.email'],
      censor: '[disamarkan]',
    },
  });
}
