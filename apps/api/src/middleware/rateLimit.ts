import type { Request, RequestHandler } from 'express';
import { AppError } from './errors';

/** Penyimpan penghitung. Implementasi sungguhan ada di db/rateLimitStore.ts (Postgres). */
export interface RateLimitStore {
  /** Naikkan penghitung (key, windowStart) secara atomik; kembalikan nilai barunya. */
  hit(key: string, windowStart: Date): Promise<number>;
}

export interface RateLimitOptions {
  store: RateLimitStore;
  /** Awalan kunci, mis. "auth:start:ip". */
  name: string;
  limit: number;
  windowSeconds: number;
  /** Bagian kunci yang membedakan pemohon (IP, id pengguna, hash email). */
  keyOf: (req: Request) => string;
  now?: () => number;
}

/** Awal jendela tetap yang memuat `nowMs`. */
export function windowStartOf(nowMs: number, windowSeconds: number): Date {
  const size = windowSeconds * 1000;
  return new Date(Math.floor(nowMs / size) * size);
}

/** Pembatas laju jendela tetap, keadaan di penyimpan bersama (Postgres), bukan memori. */
export function rateLimit(opts: RateLimitOptions): RequestHandler {
  const clock = opts.now ?? Date.now;
  return async (req, _res, next) => {
    const nowMs = clock();
    const start = windowStartOf(nowMs, opts.windowSeconds);
    const count = await opts.store.hit(`${opts.name}:${opts.keyOf(req)}`, start);
    if (count > opts.limit) {
      const retry = Math.max(1, Math.ceil((start.getTime() + opts.windowSeconds * 1000 - nowMs) / 1000));
      return next(
        new AppError(429, 'RATE_LIMITED', 'Terlalu banyak permintaan. Coba lagi nanti.', {
          'Retry-After': String(retry),
        }),
      );
    }
    next();
  };
}
