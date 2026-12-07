import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { auth } from '@avanboard/shared';
import { trackEvent } from '@/analytics';
import { detectLang, getMessages } from '@/i18n';
import { ApiError } from '@/lib/api';
import { Button } from '@/ui/Button';
import { authApi } from './authApi';
import { authErrorText } from './authErrors';
import { useAuth } from './authContext';

type View =
  | { kind: 'checking' }
  | { kind: 'missing' }
  | { kind: 'invalid' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; email: string };

/** Token ada di fragmen (#t=...), jadi tidak pernah terkirim ke server saat halaman dibuka. */
function tokenFromHash(hash: string): string | null {
  const raw = new URLSearchParams(hash.replace(/^#/, '')).get('t');
  return raw && auth.linkToken.safeParse(raw).success ? raw : null;
}

/**
 * /masuk/tautan: tampilkan "Masuk sebagai x?" dulu. Token baru dipakai (POST verify-link)
 * saat tombol ditekan, supaya pemindai email tidak menghabiskannya (rencana 11.1).
 */
export function LinkPage() {
  const t = getMessages(detectLang());
  const { hash } = useLocation();
  const navigate = useNavigate();
  const { signedIn } = useAuth();
  const token = tokenFromHash(hash);

  const [view, setView] = useState<View>(token ? { kind: 'checking' } : { kind: 'missing' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) {
      setView({ kind: 'missing' });
      return;
    }
    const ctrl = new AbortController();
    setView({ kind: 'checking' });
    authApi
      .peekLink(token, ctrl.signal)
      .then((r) => setView({ kind: 'ready', email: r.email }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof ApiError && err.code === 'LINK_INVALID') setView({ kind: 'invalid' });
        else setView({ kind: 'error', message: authErrorText(t, err) });
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t stabil per bahasa
  }, [token]);

  async function confirm() {
    if (!token) return;
    setBusy(true);
    try {
      const res = await authApi.verifyLink(token);
      trackEvent('login_success');
      signedIn(res.user);
      void navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'LINK_INVALID') setView({ kind: 'invalid' });
      else setView({ kind: 'error', message: authErrorText(t, err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-paper p-6 text-ink">
      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">{t.auth.link.title}</h1>

        {view.kind === 'checking' && <p role="status">{t.auth.link.checking}</p>}

        {view.kind === 'ready' && (
          <>
            <p>{t.auth.link.confirm(view.email)}</p>
            <Button className="w-full" disabled={busy} onClick={() => void confirm()}>
              {busy ? t.auth.verifying : t.auth.link.continue}
            </Button>
            <Button tone="ghost" className="w-full" onClick={() => void navigate('/', { replace: true })}>
              {t.auth.link.notMe}
            </Button>
          </>
        )}

        {(view.kind === 'invalid' || view.kind === 'missing' || view.kind === 'error') && (
          <>
            <p role="alert" className="text-danger">
              {view.kind === 'invalid' && t.auth.link.invalid}
              {view.kind === 'missing' && t.auth.link.missing}
              {view.kind === 'error' && view.message}
            </p>
            <Link to="/masuk" className="inline-block underline">
              {t.auth.link.requestNew}
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
