/**
 * Samarkan URL sebelum dikirim ke analitik (rencana 8.6):
 *   /s/<token> -> /s/[token], /b/<id> -> /b/[id], buang query dan fragmen.
 * Jaring pengaman: segmen ke-2 yang tampak seperti pengenal (panjang >= 16)
 * pada jalur lain juga disamarkan.
 */
export function scrubUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw, 'https://placeholder.invalid');
  } catch {
    return '/';
  }
  const segments = url.pathname.split('/').filter(Boolean);
  const [first, second] = segments;

  let path: string;
  if (first === 's' && second !== undefined) path = '/s/[token]';
  else if (first === 'b' && second !== undefined) path = '/b/[id]';
  else if (first !== undefined && second !== undefined && second.length >= 16) path = `/${first}/[id]`;
  else path = `/${segments.join('/')}`;

  const origin = url.origin === 'https://placeholder.invalid' ? '' : url.origin;
  return `${origin}${path}`;
}
