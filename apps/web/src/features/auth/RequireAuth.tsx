import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { detectLang, getMessages } from '@/i18n';
import { useAuth } from './authContext';

/** Penjaga rute: belum masuk -> /masuk?next=<halaman ini>. Dipakai sebagai rute tata letak. */
export function RequireAuth() {
  const { state, ensure } = useAuth();
  const loc = useLocation();
  const t = getMessages(detectLang());

  useEffect(() => {
    ensure();
  }, [ensure]);

  if (state.status === 'anon') {
    const next = encodeURIComponent(`${loc.pathname}${loc.search}`);
    return <Navigate to={`/masuk?next=${next}`} replace />;
  }
  if (state.status !== 'authed') {
    return (
      <main className="grid min-h-dvh place-items-center bg-paper text-ink">
        <p role="status">{t.auth.loading}</p>
      </main>
    );
  }
  return <Outlet />;
}
