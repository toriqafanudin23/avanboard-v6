import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi, unauth, USER } from '@/test/mockApi';
import { AuthProvider } from './AuthProvider';
import { RequireAuth } from './RequireAuth';

afterEach(() => vi.unstubAllGlobals());

function Where() {
  const l = useLocation();
  return <p data-testid="where">{`${l.pathname}${l.search}`}</p>;
}

function setup(url: string) {
  const router = createMemoryRouter(
    [
      { path: '/masuk', element: <Where /> },
      { element: <RequireAuth />, children: [{ path: '/dashboard', element: <p>rahasia</p> }] },
    ],
    { initialEntries: [url] },
  );
  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
}

describe('RequireAuth', () => {
  it('belum masuk -> /masuk?next=<halaman>', async () => {
    mockApi({ 'GET /api/auth/me': () => unauth });
    setup('/dashboard?tab=1');
    expect(await screen.findByTestId('where')).toHaveTextContent('/masuk?next=%2Fdashboard%3Ftab%3D1');
  });

  it('sudah masuk -> isi rute tampil', async () => {
    mockApi({ 'GET /api/auth/me': () => ({ body: { user: USER } }) });
    setup('/dashboard');
    expect(await screen.findByText('rahasia')).toBeInTheDocument();
  });

  it('selama memuat: tidak menampilkan isi dan tidak mengalihkan', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => undefined)));
    setup('/dashboard');
    expect(screen.queryByText('rahasia')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
