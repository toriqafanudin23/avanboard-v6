import { describe, expect, it } from 'vitest';
import { cookieNames, formatChallengeCookie, parseChallengeCookie, readCookie } from './cookies';

const ID = '3f0c1d52-9a4e-4c7b-8e21-5d6f7a8b9c0d';
const SECRET = 'a'.repeat(43);

describe('cookies', () => {
  it('nama: __Host- kecuali development', () => {
    expect(cookieNames({ NODE_ENV: 'production' })).toEqual({ challenge: '__Host-lc', session: '__Host-sid' });
    expect(cookieNames({ NODE_ENV: 'test' }).session).toBe('__Host-sid');
    expect(cookieNames({ NODE_ENV: 'development' })).toEqual({ challenge: 'lc', session: 'sid' });
  });

  it('readCookie memilih nama yang tepat', () => {
    const h = 'a=1; __Host-lc=abc; b=2';
    expect(readCookie(h, '__Host-lc')).toBe('abc');
    expect(readCookie(h, 'lc')).toBeUndefined();
    expect(readCookie(undefined, 'a')).toBeUndefined();
  });

  it('cookie tantangan: bolak-balik dan menolak bentuk salah', () => {
    const v = formatChallengeCookie({ id: ID, secret: SECRET });
    expect(parseChallengeCookie(v)).toEqual({ id: ID, secret: SECRET });
    expect(parseChallengeCookie(undefined)).toBeUndefined();
    expect(parseChallengeCookie(`${ID}`)).toBeUndefined();
    expect(parseChallengeCookie(`bukan-uuid.${SECRET}`)).toBeUndefined();
    expect(parseChallengeCookie(`${ID}.pendek`)).toBeUndefined();
    expect(parseChallengeCookie(`${ID}.${SECRET}.x`)).toBeUndefined();
  });
});
