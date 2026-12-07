import { describe, expect, it } from 'vitest';
import { safeNext } from './safeNext';

describe('safeNext', () => {
  it('jalur dalam aplikasi lolos, termasuk query', () => {
    expect(safeNext('/b/123')).toBe('/b/123');
    expect(safeNext('/dashboard?x=1')).toBe('/dashboard?x=1');
  });
  it('pengalihan terbuka ditolak', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', 'dashboard']) {
      expect(safeNext(bad), bad).toBe('/dashboard');
    }
  });
  it('tidak kembali ke halaman masuk; kosong -> bawaan', () => {
    expect(safeNext('/masuk')).toBe('/dashboard');
    expect(safeNext('/masuk/tautan')).toBe('/dashboard');
    expect(safeNext(null)).toBe('/dashboard');
    expect(safeNext(undefined, '/x')).toBe('/x');
  });
});
