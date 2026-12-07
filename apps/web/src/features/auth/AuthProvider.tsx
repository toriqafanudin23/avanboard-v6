import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { authApi } from './authApi';
import { AuthContext, type AuthContextValue, type AuthState, type AuthUser } from './authContext';

/**
 * Status masuk. Sesi dimuat lewat `ensure()` (GET /auth/me), bukan otomatis di setiap halaman:
 * pengunjung landing tidak memicu permintaan 401 yang sia-sia. 401 = belum masuk.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'unknown' });
  const started = useRef(false);

  const ensure = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setState({ status: 'loading' });
    authApi
      .me()
      .then((r) => setState({ status: 'authed', user: r.user }))
      .catch(() => setState({ status: 'anon' }));
  }, []);

  const signedIn = useCallback((user: AuthUser) => {
    started.current = true;
    setState({ status: 'authed', user });
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setState({ status: 'anon' });
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ state, ensure, signedIn, signOut }),
    [state, ensure, signedIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
