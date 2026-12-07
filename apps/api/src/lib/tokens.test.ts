import { describe, expect, it } from 'vitest';
import { bufferEqual, codeHmac, randomCode, randomToken, sha256, sha256Hex } from './tokens';

describe('tokens', () => {
  it('randomToken: 32 byte -> 43 karakter base64url, tidak berulang', () => {
    const a = randomToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(randomToken()).not.toBe(a);
  });

  it('randomCode: selalu 6 digit, nol di depan dipertahankan', () => {
    for (let i = 0; i < 300; i++) expect(randomCode()).toMatch(/^\d{6}$/);
  });

  it('sha256 dan sha256Hex konsisten', () => {
    expect(sha256('a').toString('hex')).toBe(sha256Hex('a'));
    expect(sha256Hex('a')).toBe('ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb');
  });

  it('codeHmac terikat ke pepper, id, dan kode', () => {
    const base = codeHmac('pepper', 'id-1', '123456');
    expect(bufferEqual(base, codeHmac('pepper', 'id-1', '123456'))).toBe(true);
    expect(bufferEqual(base, codeHmac('pepper', 'id-1', '123457'))).toBe(false);
    expect(bufferEqual(base, codeHmac('pepper', 'id-2', '123456'))).toBe(false);
    expect(bufferEqual(base, codeHmac('lain', 'id-1', '123456'))).toBe(false);
  });

  it('bufferEqual: panjang beda -> false tanpa melempar', () => {
    expect(bufferEqual(Buffer.alloc(1), Buffer.alloc(2))).toBe(false);
  });
});
