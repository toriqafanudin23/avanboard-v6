import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockApi, USER } from '@/test/mockApi';
import { AuthProvider } from './AuthProvider';
import { LinkPage } from './LinkPage';

vi.mock('@/analytics', () => ({ trackEvent: vi.fn() }));

const TOKEN = 'A'.repeat(43);

beforeEach(() => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('id-ID');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setup(hash: string) {
  const router = createMemoryRouter(
    [
      { path: '/masuk/tautan', element: <LinkPage /> },
      { path: '/dashboard', element: <p>halaman dashboard</p> },
      { path: '/', element: <p>beranda</p> },
      { path: '/masuk', element: <p>halaman masuk</p> },
    ],
    { initialEntries: [{ pathname: '/masuk/tautan', hash }] },
  );
  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
}

describe('LinkPage', () => {
  it('menampilkan email tujuan; token BELUM dipakai sebelum tombol ditekan', async () => {
    const api = mockApi({
      'POST /api/auth/peek-link': () => ({ body: { email: 'guru@sekolah.id' } }),
      'POST /api/auth/verify-link': () => ({ body: { user: USER } }),
    });
    setup(`#t=${TOKEN}`);
    expect(await screen.findByText('Masuk sebagai guru@sekolah.id?')).toBeInTheDocument();
    expect(api.count('POST /api/auth/verify-link')).toBe(0);
    expect(api.calls[0]?.body).toEqual({ token: TOKEN });

    fireEvent.click(screen.getByRole('button', { name: 'Lanjutkan masuk' }));
    expect(await screen.findByText('halaman dashboard')).toBeInTheDocument();
    expect(api.count('POST /api/auth/verify-link')).toBe(1);
  });

  it('"Bukan saya" tidak memakai token', async () => {
    const api = mockApi({ 'POST /api/auth/peek-link': () => ({ body: { email: 'a@b.id' } }) });
    setup(`#t=${TOKEN}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Bukan saya' }));
    expect(await screen.findByText('beranda')).toBeInTheDocument();
    expect(api.count('POST /api/auth/verify-link')).toBe(0);
  });

  it('tautan terpakai atau kedaluwarsa (410): pesan dan jalan minta baru', async () => {
    mockApi({ 'POST /api/auth/peek-link': () => ({ status: 410, body: { error: 'x', code: 'LINK_INVALID' } }) });
    setup(`#t=${TOKEN}`);
    expect(await screen.findByRole('alert')).toHaveTextContent('Tautan sudah dipakai atau kedaluwarsa.');
    expect(screen.getByRole('link', { name: 'Minta tautan baru' })).toHaveAttribute('href', '/masuk');
  });

  it('tanpa token atau token cacat: tidak memanggil API', async () => {
    const api = mockApi({});
    setup('');
    expect(await screen.findByRole('alert')).toHaveTextContent('Tautan tidak lengkap');
    expect(api.calls).toHaveLength(0);
  });

  it('token cacat (bukan 43 karakter base64url) ditolak di klien', async () => {
    const api = mockApi({});
    setup('#t=pendek');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(api.calls).toHaveLength(0);
  });
});
