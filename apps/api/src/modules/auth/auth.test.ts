import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../../middleware/errors';
import { sha256 } from '../../lib/tokens';
import { TEST_CRON_SECRET, testApp } from '../../test/helpers';

// Skenario rencana 11.1. Butuh Postgres sungguhan dengan migrasi diterapkan
// (CI mengisi TEST_DATABASE_URL, role avan_app).
const url = process.env.TEST_DATABASE_URL;
const T0 = new Date('2026-12-07T03:00:00Z');
const DAY = 86_400_000;

describe.skipIf(!url)('auth (Postgres sungguhan)', () => {
  let now = T0;
  const { app, db, mailer } = testApp({ DATABASE_URL: url }, () => now);
  const jam = (ms: number) => ms * 3_600_000;
  let counter = Math.floor(Math.random() * 60_000);
  const email = () => `u${Date.now()}x${counter++}@example.test`;
  /** IP unik per panggilan agar batas laju antar-tes tidak saling mengganggu. */
  const ip = () => `198.51.${(counter >> 8) & 255}.${counter++ & 255}`;

  beforeAll(async () => {
    // jendela batas laju memakai jam palsu: bersihkan sisa lari sebelumnya
    await db.deleteFrom('rate_limits').where('key', 'like', 'auth:%').execute();
  });
  beforeEach(() => {
    now = T0;
    mailer.sent = [];
  });
  afterAll(async () => {
    await db.deleteFrom('users').where('email', 'like', '%@example.test').execute();
    await db.deleteFrom('login_challenges').where('email', 'like', '%@example.test').execute();
    await db.destroy();
  });

  type Res = request.Response;
  const post = (path: string, body: unknown, o: { cookie?: string; ip?: string } = {}) => {
    const r = request(app)
      .post(`/api/auth${path}`)
      .set('Sec-Fetch-Site', 'same-origin')
      .set('X-Forwarded-For', o.ip ?? ip())
      .set('User-Agent', 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36');
    if (o.cookie) r.set('Cookie', o.cookie);
    return r.send(body as object);
  };
  const get = (path: string, cookie?: string) => {
    const r = request(app).get(`/api/auth${path}`);
    return cookie ? r.set('Cookie', cookie) : r;
  };
  const del = (path: string, cookie: string) =>
    request(app).delete(`/api/auth${path}`).set('Sec-Fetch-Site', 'same-origin').set('Cookie', cookie);

  /** "nama=nilai" dari Set-Cookie; undefined bila tidak ada atau sedang dihapus. */
  function cookieOf(res: Res, name: string): string | undefined {
    const list = (res.headers['set-cookie'] as unknown as string[] | undefined) ?? [];
    const line = list.find((c) => c.startsWith(`${name}=`));
    if (!line || /Max-Age=0(;|$)/.test(line)) return undefined;
    return line.split(';')[0];
  }
  const rawCookie = (res: Res, name: string) =>
    ((res.headers['set-cookie'] as unknown as string[] | undefined) ?? []).find((c) => c.startsWith(`${name}=`));

  /** Minta tantangan; ambil kode, token tautan, dan cookie dari email dan respons. */
  async function start(addr = email(), o: { cookie?: string; ip?: string; lang?: string } = {}) {
    const res = await post('/start', { email: addr, lang: o.lang ?? 'id' }, o);
    const mail = mailer.sent.filter((m) => m.to === addr.toLowerCase()).at(-1);
    return {
      res,
      addr,
      lc: cookieOf(res, '__Host-lc'),
      code: /\n(\d{6})\n/.exec(mail?.text ?? '')?.[1] ?? '',
      token: /#t=([A-Za-z0-9_-]{43})/.exec(mail?.text ?? '')?.[1] ?? '',
      mail,
    };
  }
  const login = async () => {
    const c = await start();
    const res = await post('/verify-code', { code: c.code }, { cookie: c.lc });
    return { c, res, sid: cookieOf(res, '__Host-sid') ?? '' };
  };
  const wrongCode = (code: string) => (code === '000000' ? '000001' : '000000');

  it('start: 202 seragam, cookie lc aman, email berisi kode dan tautan, DB hanya hash', async () => {
    const known = await login(); // email terdaftar
    const a = await start(known.c.addr);
    const b = await start(); // email baru
    expect(a.res.status).toBe(202);
    expect(b.res.status).toBe(202);
    expect(a.res.body).toEqual(b.res.body);

    const raw = rawCookie(b.res, '__Host-lc') ?? '';
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=600']) expect(raw).toContain(flag);
    expect(raw).not.toContain('Domain');

    expect(b.mail?.subject).toBe('Masuk ke Avanboard');
    expect(b.mail?.subject).not.toContain(b.code);
    expect(b.mail?.html).toBeTruthy();
    expect(b.mail?.text).toContain(`http://localhost:3000/masuk/tautan#t=${b.token}`);

    const row = await db
      .selectFrom('login_challenges')
      .selectAll()
      .where('email', '=', b.addr)
      .executeTakeFirstOrThrow();
    expect(row.link_token_hash.equals(sha256(b.token))).toBe(true);
    expect(row.code_hash.toString('utf8')).not.toContain(b.code);
    expect(row.expires_at.getTime() - row.created_at.getTime()).toBe(600_000);
    expect(row.ip_prefix).toMatch(/^198\.51\.\d+\.0\/24$/);
  });

  it('start: email dinormalisasi, bahasa en, masukan salah ditolak', async () => {
    const c = await start(`Mixed.${email()}`, { lang: 'en' });
    expect(c.res.status).toBe(202);
    expect(c.mail?.subject).toBe('Sign in to Avanboard');
    const bad = await post('/start', { email: 'bukan-email' });
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe('VALIDATION');
    const noOrigin = await request(app).post('/api/auth/start').send({ email: email() });
    expect(noOrigin.status).toBe(403);
  });

  it('verify-code: berhasil membuat akun dan sesi; cookie sid aman; lc dihapus; me jalan', async () => {
    const { c, res, sid } = await login();
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(c.addr);
    const raw = rawCookie(res, '__Host-sid') ?? '';
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', `Max-Age=${30 * 86_400}`]) {
      expect(raw).toContain(flag);
    }
    expect(rawCookie(res, '__Host-lc')).toMatch(/Max-Age=0/);

    const me = await get('/me', sid);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(c.addr);

    // sesi di DB hanya berupa hash
    const token = sid.split('=')[1] ?? '';
    const s = await db.selectFrom('sessions').select('token_hash').where('token_hash', '=', sha256(token)).execute();
    expect(s).toHaveLength(1);
  });

  it('verify-code: sekali pakai', async () => {
    const c = await start();
    expect((await post('/verify-code', { code: c.code }, { cookie: c.lc })).status).toBe(200);
    const again = await post('/verify-code', { code: c.code }, { cookie: c.lc });
    expect(again.status).toBe(401);
    expect(again.body.code).toBe('CHALLENGE_INVALID');
  });

  it('verify-code: 5 tebakan salah mematikan tantangan, kode benar pun ditolak, tautan ikut mati', async () => {
    const c = await start();
    for (let i = 4; i >= 0; i--) {
      const r = await post('/verify-code', { code: wrongCode(c.code) }, { cookie: c.lc });
      expect(r.status).toBe(401);
      expect(r.body.code).toBe('INVALID_CODE');
      expect(r.body.attemptsLeft).toBe(i);
    }
    const right = await post('/verify-code', { code: c.code }, { cookie: c.lc });
    expect(right.status).toBe(401);
    expect(right.body.code).toBe('CHALLENGE_INVALID');
    expect((await post('/peek-link', { token: c.token })).status).toBe(410);
    expect((await post('/verify-link', { token: c.token })).status).toBe(410);
  });

  it('verify-code: kode hanya diterima dari peramban yang meminta', async () => {
    const c = await start();
    const none = await post('/verify-code', { code: c.code });
    expect(none.status).toBe(400);
    expect(none.body.code).toBe('NO_CHALLENGE');

    const other = await start(); // peramban lain, tantangan lain
    const stolen = `${(c.lc ?? '').split('=')[1]!.split('.')[0]}.${(other.lc ?? '').split('.')[1]}`;
    const wrong = await post('/verify-code', { code: c.code }, { cookie: `__Host-lc=${stolen}` });
    expect(wrong.status).toBe(401);
    expect(wrong.body.code).toBe('CHALLENGE_INVALID');

    // percobaan peramban asing tidak membakar jatah tebakan pemilik
    const ok = await post('/verify-code', { code: c.code }, { cookie: c.lc });
    expect(ok.status).toBe(200);
  });

  it('kedaluwarsa 10 menit: kode dan tautan sama-sama gagal', async () => {
    const c = await start();
    now = new Date(T0.getTime() + 10 * 60_000 + 1000);
    expect((await post('/verify-code', { code: c.code }, { cookie: c.lc })).status).toBe(401);
    expect((await post('/peek-link', { token: c.token })).status).toBe(410);
    expect((await post('/verify-link', { token: c.token })).status).toBe(410);
  });

  it('peek-link tidak menandai terpakai; verify-link membuat sesi di perangkat ini; sekali pakai', async () => {
    const c = await start();
    for (let i = 0; i < 2; i++) {
      const p = await post('/peek-link', { token: c.token });
      expect(p.status).toBe(200);
      expect(p.body).toEqual({ email: c.addr });
    }
    // perangkat lain: tanpa cookie lc
    const v = await post('/verify-link', { token: c.token });
    expect(v.status).toBe(200);
    expect(cookieOf(v, '__Host-sid')).toBeTruthy();
    const again = await post('/verify-link', { token: c.token });
    expect(again.status).toBe(410);
    expect(again.body.code).toBe('LINK_INVALID');
    // aturan "pilih salah satu": kode ikut tidak berlaku
    expect((await post('/verify-code', { code: c.code }, { cookie: c.lc })).status).toBe(401);
    expect((await post('/peek-link', { token: c.token })).status).toBe(410);
  });

  it('kode dan tautan serentak: tepat satu menang, satu sesi', async () => {
    const c = await start();
    const [a, b] = await Promise.all([
      post('/verify-code', { code: c.code }, { cookie: c.lc }),
      post('/verify-link', { token: c.token }),
    ]);
    expect([a.status, b.status].filter((s) => s === 200)).toHaveLength(1);
    const user = await db.selectFrom('users').select('id').where('email', '=', c.addr).executeTakeFirstOrThrow();
    const n = await db.selectFrom('sessions').select('id').where('user_id', '=', user.id).execute();
    expect(n).toHaveLength(1);
  });

  it('dua tebakan kode benar serentak: satu sesi saja', async () => {
    const c = await start();
    const rs = await Promise.all([1, 2, 3].map(() => post('/verify-code', { code: c.code }, { cookie: c.lc })));
    expect(rs.filter((r) => r.status === 200)).toHaveLength(1);
    const user = await db.selectFrom('users').select('id').where('email', '=', c.addr).executeTakeFirstOrThrow();
    expect(await db.selectFrom('sessions').select('id').where('user_id', '=', user.id).execute()).toHaveLength(1);
  });

  it('tantangan lama tetap berlaku saat ada permintaan baru untuk email yang sama', async () => {
    const first = await start();
    now = new Date(T0.getTime() + 2 * 60_000);
    const second = await start(first.addr); // pihak lain: tanpa cookie
    expect(second.res.status).toBe(202);
    expect(second.code).not.toBe('');
    const ok = await post('/verify-code', { code: first.code }, { cookie: first.lc });
    expect(ok.status).toBe(200);
  });

  it('jeda kirim ulang hanya untuk peramban yang sama; pihak lain tidak terkunci', async () => {
    const first = await start();
    const again = await post('/start', { email: first.addr }, { cookie: first.lc });
    expect(again.status).toBe(429);
    expect(again.body.code).toBe('RESEND_COOLDOWN');
    expect(Number(again.headers['retry-after'])).toBeGreaterThan(0);
    expect((await start(first.addr)).res.status).toBe(202); // tanpa cookie lc
    now = new Date(T0.getTime() + 61_000);
    expect((await post('/start', { email: first.addr }, { cookie: first.lc })).status).toBe(202);
  });

  it('batas laju: per IP 20/jam dan per email 10/jam, dengan Retry-After', async () => {
    const sameIp = ip();
    for (let i = 0; i < 20; i++) expect((await post('/start', { email: email() }, { ip: sameIp })).status).toBe(202);
    const blockedIp = await post('/start', { email: email() }, { ip: sameIp });
    expect(blockedIp.status).toBe(429);
    expect(blockedIp.body.code).toBe('RATE_LIMITED');
    expect(blockedIp.headers['retry-after']).toBeDefined();

    const addr = email();
    for (let i = 0; i < 10; i++) expect((await post('/start', { email: addr })).status).toBe(202);
    const blockedEmail = await post('/start', { email: addr });
    expect(blockedEmail.status).toBe(429);
    expect(blockedEmail.headers['retry-after']).toBeDefined();
  });

  it('batas laju verify-code per IP', async () => {
    const same = ip();
    let last = 0;
    for (let i = 0; i < 31; i++) last = (await post('/verify-code', { code: '123456' }, { ip: same })).status;
    expect(last).toBe(429);
  });

  it('email gagal terkirim: 502, tanpa cookie, tantangan dibuang', async () => {
    const spy = vi.spyOn(mailer, 'send').mockRejectedValueOnce(new AppError(502, 'MAIL_FAILED', 'Email belum terkirim, coba lagi.'));
    const addr = email();
    const res = await post('/start', { email: addr });
    spy.mockRestore();
    expect(res.status).toBe(502);
    expect(res.body.code).toBe('MAIL_FAILED');
    expect(cookieOf(res, '__Host-lc')).toBeUndefined();
    expect(await db.selectFrom('login_challenges').select('id').where('email', '=', addr).execute()).toHaveLength(0);
  });

  it('email berbeda huruf besar-kecil menjadi satu pengguna', async () => {
    const base = email();
    const a = await start(base);
    await post('/verify-code', { code: a.code }, { cookie: a.lc });
    const b = await start(base.toUpperCase());
    const r = await post('/verify-code', { code: b.code }, { cookie: b.lc });
    expect(r.status).toBe(200);
    expect(await db.selectFrom('users').select('id').where('email', '=', base).execute()).toHaveLength(1);
  });

  it('logout mencabut sesi; tanpa cookie tetap 200', async () => {
    const { sid } = await login();
    const out = await post('/logout', {}, { cookie: sid });
    expect(out.status).toBe(200);
    expect(rawCookie(out, '__Host-sid')).toMatch(/Max-Age=0/);
    expect((await get('/me', sid)).status).toBe(401);
    expect((await post('/logout', {})).status).toBe(200);
  });

  it('me tanpa atau dengan token ngawur -> 401', async () => {
    const none = await get('/me');
    expect(none.status).toBe(401);
    expect(none.body.code).toBe('UNAUTHENTICATED');
    expect((await get('/me', `__Host-sid=${'x'.repeat(43)}`)).status).toBe(401);
  });

  it('sessions: daftar dengan penanda current, cabut sesi lain, tidak bisa cabut milik orang', async () => {
    const a = await login();
    const emailA = a.c.addr;
    const second = await start(emailA);
    const r2 = await post('/verify-code', { code: second.code }, { cookie: second.lc });
    const sidB = cookieOf(r2, '__Host-sid') ?? '';

    const list = await get('/sessions', a.sid);
    expect(list.status).toBe(200);
    expect(list.body.sessions).toHaveLength(2);
    expect(list.body.sessions.filter((s: { current: boolean }) => s.current)).toHaveLength(1);
    expect(list.body.sessions[0].ipPrefix).toMatch(/\/24$/);

    const other = list.body.sessions.find((s: { current: boolean }) => !s.current).id as string;
    const stranger = await login();
    expect((await del(`/sessions/${other}`, stranger.sid)).status).toBe(404); // milik orang lain
    expect((await get('/me', sidB)).status).toBe(200);

    expect((await del(`/sessions/${other}`, a.sid)).status).toBe(200);
    expect((await get('/me', sidB)).status).toBe(401);
    expect((await del('/sessions/bukan-uuid', a.sid)).status).toBe(400);

    const cur = list.body.sessions.find((s: { current: boolean }) => s.current).id as string;
    expect((await del(`/sessions/${cur}`, a.sid)).status).toBe(200);
    expect((await get('/me', a.sid)).status).toBe(401);
  });

  it('sesi: geser 30 hari, batas mutlak 90 hari', async () => {
    const { sid } = await login();
    for (const d of [29, 57, 85, 89]) {
      now = new Date(T0.getTime() + d * DAY);
      expect((await get('/me', sid)).status, `hari ${d}`).toBe(200);
    }
    now = new Date(T0.getTime() + 91 * DAY);
    expect((await get('/me', sid)).status).toBe(401);
  });

  it('sesi diperpanjang hanya bila terakhir dilihat > 1 jam, dan cookie disegarkan', async () => {
    const { sid } = await login();
    now = new Date(T0.getTime() + jam(0.5));
    expect(rawCookie(await get('/me', sid), '__Host-sid')).toBeUndefined();
    now = new Date(T0.getTime() + jam(2));
    const res = await get('/me', sid);
    expect(rawCookie(res, '__Host-sid')).toMatch(/Max-Age=\d+/);
  });

  it('pembersihan harian menghapus tantangan dan sesi kedaluwarsa', async () => {
    now = new Date('2020-01-01T00:00:00Z');
    await login();
    await start();
    now = T0;
    const res = await request(app).post('/api/jobs/cleanup').set('Authorization', `Bearer ${TEST_CRON_SECRET}`);
    expect(res.status).toBe(200);
    expect(res.body.challengesDeleted).toBeGreaterThanOrEqual(2);
    expect(res.body.sessionsDeleted).toBeGreaterThanOrEqual(1);
  });
});
