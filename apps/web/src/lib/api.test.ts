import { auth } from '@avanboard/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from './api';
import { mockApi, USER } from '@/test/mockApi';

afterEach(() => vi.unstubAllGlobals());

describe('api', () => {
  it('jawaban sah divalidasi dengan skema shared', async () => {
    mockApi({ 'GET /api/auth/me': () => ({ body: { user: USER } }) });
    const r = await api('/auth/me', { schema: auth.userResponse });
    expect(r.user.email).toBe('a@b.id');
  });

  it('bentuk jawaban salah -> BAD_RESPONSE', async () => {
    mockApi({ 'GET /api/auth/me': () => ({ body: { user: { id: 'x' } } }) });
    await expect(api('/auth/me', { schema: auth.userResponse })).rejects.toMatchObject({ code: 'BAD_RESPONSE' });
  });

  it('galat API: kode, attemptsLeft, Retry-After', async () => {
    mockApi({
      'POST /api/auth/verify-code': () => ({
        status: 401,
        body: { error: 'Kode salah.', code: 'INVALID_CODE', attemptsLeft: 3 },
        headers: { 'Retry-After': '7' },
      }),
    });
    const err = await api('/auth/verify-code', { method: 'POST', body: { code: '1' } }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 401, code: 'INVALID_CODE', extra: { attemptsLeft: 3, retryAfter: 7 } });
  });

  it('jaringan putus -> NETWORK; kirim JSON dengan Content-Type', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('gagal'))));
    await expect(api('/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK' });

    const fn = vi.fn(() => Promise.resolve(new Response('{}')));
    vi.stubGlobal('fetch', fn);
    await api('/x', { method: 'POST', body: { a: 1 } });
    expect(fn).toHaveBeenCalledWith(
      '/api/x',
      expect.objectContaining({ method: 'POST', body: '{"a":1}', headers: { 'Content-Type': 'application/json' } }),
    );
  });
});
