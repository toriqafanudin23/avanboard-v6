import { describe, expect, it } from 'vitest';
import { buildLoginEmail, formatTimeWib } from './loginEmail';

const base = {
  link: 'https://avan.example/masuk/tautan#t=TOKEN',
  code: '042517',
  device: 'Chrome di Android',
  time: '14.05',
};

describe('buildLoginEmail', () => {
  it('id: kode tidak di subjek; teks polos memuat tautan, kode, peringatan, perangkat', () => {
    const m = buildLoginEmail({ ...base, lang: 'id' });
    expect(m.subject).toBe('Masuk ke Avanboard');
    expect(m.subject).not.toContain('042517');
    for (const s of [base.link, '042517', 'Berlaku 10 menit', 'Jangan bagikan kode ini', 'abaikan email ini', 'Chrome di Android', '14.05 WIB']) {
      expect(m.text).toContain(s);
    }
    expect(m.html).toContain('lang="id"');
  });

  it('en: bahasa Inggris', () => {
    const m = buildLoginEmail({ ...base, lang: 'en' });
    expect(m.subject).toBe('Sign in to Avanboard');
    expect(m.text).toContain('Do not share this code');
  });

  it('HTML meng-escape nilai sisipan', () => {
    const m = buildLoginEmail({ ...base, lang: 'id', device: '<script>x</script>', link: 'https://a/?q="1"&r=2' });
    expect(m.html).not.toContain('<script>');
    expect(m.html).toContain('&lt;script&gt;');
    expect(m.html).toContain('&quot;1&quot;&amp;r=2');
  });

  it('formatTimeWib memakai zona WIB', () => {
    expect(formatTimeWib(new Date('2026-12-07T07:05:00Z'), 'id')).toMatch(/^14[.:]05$/);
  });
});
