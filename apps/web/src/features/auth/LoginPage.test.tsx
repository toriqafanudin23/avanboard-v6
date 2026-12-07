import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockApi, unauth, USER } from '@/test/mockApi';
import { AuthProvider } from './AuthProvider';
import { LoginPage } from './LoginPage';

vi.mock('@/analytics', () => ({ trackEvent: vi.fn() }));

beforeEach(() => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('id-ID');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setup(url = '/masuk?next=/dashboard') {
  const router = createMemoryRouter(
    [
      { path: '/masuk', element: <LoginPage /> },
      { path: '/dashboard', element: <p>halaman dashboard</p> },
    ],
    { initialEntries: [url] },
  );
  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
}

const sendEmail = (value: string) => {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Kirim tautan dan kode' }));
};

describe('LoginPage', () => {
  it('email salah ditolak di klien, tanpa permintaan', async () => {
    const api = mockApi({ 'GET /api/auth/me': () => unauth });
    setup();
    sendEmail('bukan-email');
    expect(await screen.findByRole('alert')).toHaveTextContent('Alamat email tidak sah.');
    expect(api.count('POST /api/auth/start')).toBe(0);
  });

  it('email -> kolom kode (fokus), kirim ulang tertahan hitung mundur', async () => {
    const api = mockApi({
      'GET /api/auth/me': () => unauth,
      'POST /api/auth/start': () => ({ status: 202, body: { ok: true } }),
    });
    setup();
    sendEmail('  Guru@Sekolah.ID ');
    const code = await screen.findByLabelText('Kode 6 digit');
    expect(code).toHaveAttribute('autocomplete', 'one-time-code');
    expect(code).toHaveFocus();
    expect(api.calls.find((c) => c.key === 'POST /api/auth/start')?.body).toEqual({
      email: 'guru@sekolah.id',
      lang: 'id',
    });
    expect(screen.getByText(/guru@sekolah\.id/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kirim ulang dalam 60 dtk' })).toBeDisabled();
  });

  it('kode 6 digit dikirim otomatis, lalu pindah ke tujuan', async () => {
    const api = mockApi({
      'GET /api/auth/me': () => unauth,
      'POST /api/auth/start': () => ({ status: 202, body: { ok: true } }),
      'POST /api/auth/verify-code': () => ({ body: { user: USER } }),
    });
    setup();
    sendEmail('a@b.id');
    const code = await screen.findByLabelText('Kode 6 digit');
    fireEvent.change(code, { target: { value: '12a 34-56' } }); // tempel kotor: hanya angka
    expect(await screen.findByText('halaman dashboard')).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === 'POST /api/auth/verify-code')?.body).toEqual({ code: '123456' });
  });

  it('kode salah: pesan sisa percobaan, kolom dikosongkan', async () => {
    mockApi({
      'GET /api/auth/me': () => unauth,
      'POST /api/auth/start': () => ({ status: 202, body: { ok: true } }),
      'POST /api/auth/verify-code': () => ({
        status: 401,
        body: { error: 'Kode salah.', code: 'INVALID_CODE', attemptsLeft: 4 },
      }),
    });
    setup();
    sendEmail('a@b.id');
    const code = await screen.findByLabelText('Kode 6 digit');
    fireEvent.change(code, { target: { value: '000000' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Kode salah. Sisa 4 percobaan.');
    await waitFor(() => expect(screen.getByLabelText('Kode 6 digit')).toHaveValue(''));
  });

  it('sudah ada tantangan hidup (429 jeda): langsung ke kolom kode', async () => {
    mockApi({
      'GET /api/auth/me': () => unauth,
      'POST /api/auth/start': () => ({
        status: 429,
        body: { error: 'x', code: 'RESEND_COOLDOWN' },
        headers: { 'Retry-After': '30' },
      }),
    });
    setup();
    sendEmail('a@b.id');
    expect(await screen.findByLabelText('Kode 6 digit')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kirim ulang dalam (30|29) dtk/ })).toBeDisabled();
  });

  it('sudah masuk: dialihkan dari /masuk', async () => {
    mockApi({ 'GET /api/auth/me': () => ({ body: { user: USER } }) });
    setup();
    expect(await screen.findByText('halaman dashboard')).toBeInTheDocument();
  });

  it('next berbahaya diabaikan', async () => {
    mockApi({ 'GET /api/auth/me': () => ({ body: { user: USER } }) });
    setup('/masuk?next=//evil.example');
    expect(await screen.findByText('halaman dashboard')).toBeInTheDocument();
  });
});
