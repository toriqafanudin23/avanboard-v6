import { createContext, useContext } from 'react';
import type { auth } from '@avanboard/shared';

export type AuthUser = auth.SessionUserDto;

export type AuthState =
  | { status: 'unknown' } // belum ditanya ke server (mis. landing: tanpa permintaan /me)
  | { status: 'loading' }
  | { status: 'anon' }
  | { status: 'authed'; user: AuthUser };

export interface AuthContextValue {
  state: AuthState;
  /** Muat sesi sekali bila belum. Halaman yang butuh tahu status masuk memanggilnya. */
  ensure: () => void;
  /** Dipanggil setelah masuk berhasil (kode atau tautan). */
  signedIn: (user: AuthUser) => void;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth harus di dalam <AuthProvider>');
  return v;
}
