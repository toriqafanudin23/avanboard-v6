export type Lang = 'id' | 'en';

export interface LoginEmailInput {
  lang: Lang;
  link: string;
  code: string;
  device: string;
  /** Jam permintaan sudah diformat, mis. "14.05". */
  time: string;
}

function escapeHtml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Jam di WIB untuk isi email. */
export function formatTimeWib(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

const T = {
  id: {
    subject: 'Masuk ke Avanboard',
    intro: 'Seseorang meminta masuk ke Avanboard dengan alamat email ini.',
    button: 'Masuk',
    codeLead: 'Atau ketik kode ini di peramban yang tadi meminta:',
    valid: 'Berlaku 10 menit.',
    secret: 'Jangan bagikan kode ini kepada siapa pun.',
    ignore: 'Jika bukan Anda, abaikan email ini.',
    request: (device: string, time: string) => `Permintaan dari ${device}, sekitar pukul ${time} WIB.`,
  },
  en: {
    subject: 'Sign in to Avanboard',
    intro: 'Someone asked to sign in to Avanboard with this email address.',
    button: 'Sign in',
    codeLead: 'Or type this code in the browser that asked for it:',
    valid: 'Valid for 10 minutes.',
    secret: 'Do not share this code with anyone.',
    ignore: 'If this was not you, ignore this email.',
    request: (device: string, time: string) => `Requested from ${device}, around ${time} WIB.`,
  },
} as const;

/** Email masuk: teks polos selalu ada; semua nilai sisipan di-escape di HTML. Kode tidak di subjek. */
export function buildLoginEmail(i: LoginEmailInput): { subject: string; text: string; html: string } {
  const t = T[i.lang];
  const request = t.request(i.device, i.time);
  const text = [
    t.intro,
    '',
    `${t.button}: ${i.link}`,
    '',
    t.codeLead,
    i.code,
    '',
    t.valid,
    t.secret,
    t.ignore,
    request,
  ].join('\n');

  const html = `<!doctype html>
<html lang="${i.lang}"><body style="font-family:system-ui,sans-serif;line-height:1.5;color:#1b1b1f">
<p>${escapeHtml(t.intro)}</p>
<p><a href="${escapeHtml(i.link)}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;border-radius:6px;text-decoration:none">${escapeHtml(t.button)}</a></p>
<p>${escapeHtml(t.codeLead)}</p>
<p style="font-family:ui-monospace,monospace;font-size:28px;letter-spacing:4px;margin:8px 0"><strong>${escapeHtml(i.code)}</strong></p>
<p>${escapeHtml(t.valid)} ${escapeHtml(t.secret)}</p>
<p style="color:#555">${escapeHtml(t.ignore)}<br>${escapeHtml(request)}</p>
</body></html>`;

  return { subject: t.subject, text, html };
}
