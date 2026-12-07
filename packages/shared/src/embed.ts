/** Daftar putih host lampiran. Dipakai klien DAN server; sinkron dengan CSP frame-src. */
export const EMBED_HOSTS = {
  'www.youtube-nocookie.com': 'youtube',
  'www.youtube.com': 'youtube',
  'youtu.be': 'youtube',
  'player.vimeo.com': 'vimeo',
  'vimeo.com': 'vimeo',
  'drive.google.com': 'gdrive',
} as const;

export type EmbedProvider = (typeof EMBED_HOSTS)[keyof typeof EMBED_HOSTS];

export function embedProvider(raw: string): EmbedProvider | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  return Object.prototype.hasOwnProperty.call(EMBED_HOSTS, host)
    ? EMBED_HOSTS[host as keyof typeof EMBED_HOSTS]
    : null;
}
