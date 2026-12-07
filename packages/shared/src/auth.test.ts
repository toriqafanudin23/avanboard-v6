import { describe, expect, it } from 'vitest';
import { code, email, linkToken, peekLinkResponse, sessionIdParams, startBody, userResponse } from './auth';

describe('auth schema', () => {
  it('email dinormalisasi: pangkas dan huruf kecil', () => {
    expect(email.parse('  Guru@Sekolah.ID ')).toBe('guru@sekolah.id');
  });

  it('menolak email salah atau terlalu panjang', () => {
    expect(email.safeParse('bukan-email').success).toBe(false);
    expect(email.safeParse(`${'a'.repeat(250)}@x.id`).success).toBe(false);
  });

  it('kode harus tepat 6 digit', () => {
    expect(code.safeParse('012345').success).toBe(true);
    expect(code.safeParse('12345').success).toBe(false);
    expect(code.safeParse('1234567').success).toBe(false);
    expect(code.safeParse('12a456').success).toBe(false);
  });

  it('token tautan: base64url 43 karakter', () => {
    expect(linkToken.safeParse('A'.repeat(43)).success).toBe(true);
    expect(linkToken.safeParse('A'.repeat(42)).success).toBe(false);
    expect(linkToken.safeParse('A'.repeat(42) + '+').success).toBe(false);
  });

  it('start: bahasa bawaan id', () => {
    expect(startBody.parse({ email: 'a@b.id' }).lang).toBe('id');
  });

  it('id sesi harus UUID', () => {
    expect(sessionIdParams.safeParse({ id: '3f0c1d52-9a4e-4c7b-8e21-5d6f7a8b9c0d' }).success).toBe(true);
    expect(sessionIdParams.safeParse({ id: 'bukan-uuid' }).success).toBe(false);
  });

  it('jawaban API: userResponse dan peekLinkResponse', () => {
    const user = { id: '3f0c1d52-9a4e-4c7b-8e21-5d6f7a8b9c0d', email: 'a@b.id', name: 'a' };
    expect(userResponse.safeParse({ user }).success).toBe(true);
    expect(userResponse.safeParse({ user: { ...user, id: 'x' } }).success).toBe(false);
    expect(peekLinkResponse.safeParse({ email: 'a@b.id' }).success).toBe(true);
    expect(peekLinkResponse.safeParse({}).success).toBe(false);
  });
});
