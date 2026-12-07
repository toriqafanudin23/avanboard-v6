import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createLogger } from '../lib/logger';
import { errorHandler } from './errors';
import { originGuard } from './originGuard';

const app = express();
app.use(originGuard({ appOrigin: 'https://avan.example', exemptPrefixes: ['/api/jobs/'] }));
app.get('/api/x', (_req, res) => res.json({ ok: true }));
app.post('/api/x', (_req, res) => res.json({ ok: true }));
app.post('/api/jobs/y', (_req, res) => res.json({ ok: true }));
app.use(errorHandler(createLogger({ LOG_LEVEL: 'silent', NODE_ENV: 'test' })));

describe('originGuard', () => {
  it('GET tidak diperiksa', async () => {
    await request(app).get('/api/x').expect(200);
  });

  it('POST tanpa Origin dan Sec-Fetch-Site ditolak', async () => {
    const res = await request(app).post('/api/x').expect(403);
    expect(res.body.code).toBe('CSRF_BLOCKED');
  });

  it('Sec-Fetch-Site: same-origin lolos; cross-site dan same-site ditolak', async () => {
    await request(app).post('/api/x').set('Sec-Fetch-Site', 'same-origin').expect(200);
    await request(app).post('/api/x').set('Sec-Fetch-Site', 'none').expect(200);
    await request(app).post('/api/x').set('Sec-Fetch-Site', 'cross-site').expect(403);
    await request(app).post('/api/x').set('Sec-Fetch-Site', 'same-site').expect(403);
  });

  it('Sec-Fetch-Site menang atas Origin yang tampak benar', async () => {
    await request(app)
      .post('/api/x')
      .set('Sec-Fetch-Site', 'cross-site')
      .set('Origin', 'https://avan.example')
      .expect(403);
  });

  it('tanpa Sec-Fetch-Site: Origin harus cocok dengan aplikasi atau host', async () => {
    await request(app).post('/api/x').set('Origin', 'https://avan.example').expect(200);
    await request(app).post('/api/x').set('Origin', 'https://evil.example').expect(403);
    await request(app).post('/api/x').set('Origin', 'bukan-url').expect(403);
    await request(app)
      .post('/api/x')
      .set('Host', 'avan-git-x.vercel.app')
      .set('Origin', 'https://avan-git-x.vercel.app')
      .expect(200);
  });

  it('jalur /api/jobs/ dikecualikan (dilindungi CRON_SECRET)', async () => {
    await request(app).post('/api/jobs/y').expect(200);
  });
});
