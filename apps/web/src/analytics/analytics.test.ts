import { describe, expect, it } from 'vitest';
import { ANALYTICS_EVENTS } from './events';
import { scrubUrl } from './scrubUrl';

describe('scrubUrl', () => {
  it('menyamarkan token lihat-saja', () => {
    expect(scrubUrl('https://avan.example/s/SECRETtoken123')).toBe('https://avan.example/s/[token]');
  });
  it('menyamarkan id papan', () => {
    expect(scrubUrl('https://avan.example/b/3f2a-uuid')).toBe('https://avan.example/b/[id]');
  });
  it('membuang query dan fragmen (termasuk token tautan masuk)', () => {
    expect(scrubUrl('https://avan.example/masuk/tautan#t=RAHASIA')).toBe(
      'https://avan.example/masuk/tautan',
    );
    expect(scrubUrl('https://avan.example/panduan?share=abc&x=1')).toBe(
      'https://avan.example/panduan',
    );
  });
  it('jaring pengaman: segmen panjang mirip pengenal disamarkan', () => {
    expect(scrubUrl('https://avan.example/x/0123456789abcdef0123')).toBe(
      'https://avan.example/x/[id]',
    );
  });
  it('jalur biasa tetap', () => {
    expect(scrubUrl('https://avan.example/dashboard')).toBe('https://avan.example/dashboard');
    expect(scrubUrl('/')).toBe('/');
  });
  it('masukan sampah aman', () => {
    expect(typeof scrubUrl('http://')).toBe('string');
  });
});

describe('ANALYTICS_EVENTS', () => {
  it('daftar tetap', () => {
    expect([...ANALYTICS_EVENTS]).toEqual([
      'login_success',
      'board_created',
      'share_enabled',
      'export_done',
    ]);
  });
});
