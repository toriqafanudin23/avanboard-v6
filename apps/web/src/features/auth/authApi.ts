import { auth } from '@avanboard/shared';
import { api } from '@/lib/api';
import type { Lang } from '@/i18n';

/** Pemanggil endpoint /api/auth/*. Tidak menyimpan keadaan. */
export const authApi = {
  start: (email: string, lang: Lang) => api('/auth/start', { method: 'POST', body: { email, lang } }),
  verifyCode: (code: string) =>
    api('/auth/verify-code', { method: 'POST', body: { code }, schema: auth.userResponse }),
  peekLink: (token: string, signal?: AbortSignal) =>
    api('/auth/peek-link', { method: 'POST', body: { token }, schema: auth.peekLinkResponse, signal }),
  verifyLink: (token: string) =>
    api('/auth/verify-link', { method: 'POST', body: { token }, schema: auth.userResponse }),
  logout: () => api('/auth/logout', { method: 'POST' }),
  me: (signal?: AbortSignal) => api('/auth/me', { schema: auth.userResponse, signal }),
};
