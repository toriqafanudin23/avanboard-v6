/**
 * Tujuan setelah masuk. Hanya jalur di aplikasi ini: harus diawali satu "/",
 * bukan "//" atau "/\" (pengalihan terbuka), dan bukan halaman masuk lagi.
 */
export function safeNext(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return fallback;
  if (raw === '/masuk' || raw.startsWith('/masuk/') || raw.startsWith('/masuk?')) return fallback;
  return raw;
}
