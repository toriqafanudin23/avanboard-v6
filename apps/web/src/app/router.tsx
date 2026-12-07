import { createBrowserRouter } from 'react-router';
import { LinkPage } from '@/features/auth/LinkPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LandingPage } from '@/features/landing/LandingPage';
import { NotFoundPage } from '@/features/landing/NotFoundPage';

// Rute lain (/board, /b/:id, ...) menyusul per fase.
export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/masuk', element: <LoginPage /> },
  { path: '/masuk/tautan', element: <LinkPage /> },
  { element: <RequireAuth />, children: [{ path: '/dashboard', element: <DashboardPage /> }] },
  { path: '*', element: <NotFoundPage /> },
]);
