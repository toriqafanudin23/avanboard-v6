import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { TEST_CRON_SECRET, testApp } from '../../test/helpers';

const { app, db, mailer } = testApp({ SMTP_USER: 'akun@gmail.com' });
afterAll(() => db.destroy());
const auth = { Authorization: `Bearer ${TEST_CRON_SECRET}` };

describe('/api/jobs', () => {
  it('menolak tanpa atau dengan rahasia salah', async () => {
    await request(app).get('/api/jobs/diag').expect(401);
    await request(app).get('/api/jobs/diag').set('Authorization', 'Bearer salah').expect(401);
    await request(app).post('/api/jobs/cleanup').expect(401);
  });

  it('diag menjawab dengan rahasia benar', async () => {
    const res = await request(app).get('/api/jobs/diag').set(auth).expect(200);
    expect(res.body.node).toMatch(/^v\d+/);
    expect(res.body.appUrl).toBe('http://localhost:3000');
  });

  it('smtp-test mengirim ke akun SMTP sendiri', async () => {
    await request(app).post('/api/jobs/smtp-test').set(auth).expect(200);
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]?.to).toBe('akun@gmail.com');
  });
});
