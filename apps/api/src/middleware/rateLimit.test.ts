import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createLogger } from '../lib/logger';
import { errorHandler } from './errors';
import { rateLimit, windowStartOf, type RateLimitStore } from './rateLimit';

class MemoryStore implements RateLimitStore {
  private counts = new Map<string, number>();
  hit(key: string, windowStart: Date): Promise<number> {
    const k = `${key}@${windowStart.toISOString()}`;
    const n = (this.counts.get(k) ?? 0) + 1;
    this.counts.set(k, n);
    return Promise.resolve(n);
  }
}

function appWith(now: () => number) {
  const app = express();
  app.use(
    rateLimit({ store: new MemoryStore(), name: 't', limit: 2, windowSeconds: 60, keyOf: () => 'x', now }),
  );
  app.get('/', (_req, res) => res.json({ ok: true }));
  app.use(errorHandler(createLogger({ LOG_LEVEL: 'silent', NODE_ENV: 'test' })));
  return app;
}

describe('windowStartOf', () => {
  it('membulatkan ke awal jendela', () => {
    expect(windowStartOf(125_000, 60).getTime()).toBe(120_000);
    expect(windowStartOf(120_000, 60).getTime()).toBe(120_000);
  });
});

describe('rateLimit', () => {
  it('lolos sampai batas, lalu 429 dengan Retry-After', async () => {
    const app = appWith(() => 125_000);
    await request(app).get('/').expect(200);
    await request(app).get('/').expect(200);
    const res = await request(app).get('/').expect(429);
    expect(res.body.code).toBe('RATE_LIMITED');
    expect(res.headers['retry-after']).toBe('55');
  });

  it('jendela baru mengosongkan penghitung', async () => {
    let t = 125_000;
    const app = appWith(() => t);
    for (let i = 0; i < 3; i++) await request(app).get('/');
    t = 185_000;
    await request(app).get('/').expect(200);
  });
});
