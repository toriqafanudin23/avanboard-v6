import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { testApp } from './test/helpers';

const { app, db } = testApp();
afterAll(() => db.destroy());

describe('app', () => {
  it('GET /api/healthz -> 200 dan header keamanan', async () => {
    const res = await request(app).get('/api/healthz').expect(200);
    expect(res.body).toEqual({ ok: true });
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('GET /api/readyz -> 503 ramah saat DB tidak tersambung', async () => {
    const res = await request(app).get('/api/readyz').expect(503);
    expect(res.body).toEqual({ error: 'Basis data belum siap.', code: 'NOT_READY' });
  });

  it('jalur tak dikenal -> 404 bentuk seragam', async () => {
    const res = await request(app).get('/api/tidak-ada').expect(404);
    expect(res.body).toEqual({ error: 'Tidak ditemukan.', code: 'NOT_FOUND' });
  });

  it('JSON rusak -> 400 BAD_JSON, tanpa membocorkan galat internal', async () => {
    const res = await request(app)
      .post('/api/tidak-ada')
      .set('Sec-Fetch-Site', 'same-origin')
      .set('Content-Type', 'application/json')
      .send('{bukan json')
      .expect(400);
    expect(res.body.code).toBe('BAD_JSON');
  });

  it('badan terlalu besar -> 413', async () => {
    const big = JSON.stringify({ x: 'a'.repeat(300_000) });
    const res = await request(app)
      .post('/api/tidak-ada')
      .set('Sec-Fetch-Site', 'same-origin')
      .set('Content-Type', 'application/json')
      .send(big)
      .expect(413);
    expect(res.body.code).toBe('TOO_LARGE');
  });
});
