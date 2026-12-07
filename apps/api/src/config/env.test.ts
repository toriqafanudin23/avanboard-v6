import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  AUTH_PEPPER: 'p'.repeat(32),
  CRON_SECRET: 'c'.repeat(16),
  APP_URL: 'http://localhost:3000/',
};

describe('parseEnv', () => {
  it('menerima env minimum dan memberi nilai bawaan', () => {
    const env = parseEnv(base);
    expect(env.appUrl).toBe('http://localhost:3000');
    expect(env.SMTP_PORT).toBe(465);
    expect(env.TRUST_PROXY_HOPS).toBe(1);
    expect(env.DATABASE_POOL_MAX).toBe(5);
  });

  it('gagal cepat bila rahasia wajib kosong atau pendek', () => {
    expect(() => parseEnv({ ...base, AUTH_PEPPER: '' })).toThrow(/AUTH_PEPPER/);
    expect(() => parseEnv({ ...base, CRON_SECRET: 'pendek' })).toThrow(/CRON_SECRET/);
    expect(() => parseEnv({ ...base, DATABASE_URL: undefined })).toThrow(/DATABASE_URL/);
  });

  it('nilai kosong dianggap tidak diisi', () => {
    const env = parseEnv({ ...base, SMTP_USER: '', SMTP_PASS: '' });
    expect(env.SMTP_USER).toBeUndefined();
  });

  it('APP_URL boleh diganti VERCEL_URL (pratinjau)', () => {
    const { APP_URL: _drop, ...rest } = base;
    expect(parseEnv({ ...rest, VERCEL_URL: 'avan-git-x.vercel.app' }).appUrl).toBe(
      'https://avan-git-x.vercel.app',
    );
    expect(() => parseEnv(rest)).toThrow(/APP_URL/);
  });
});
