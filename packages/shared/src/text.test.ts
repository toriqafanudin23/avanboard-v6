import { describe, expect, it } from 'vitest';
import { stripControl } from './text';

describe('stripControl', () => {
  it('membuang karakter kontrol, menjaga tab dan baris baru', () => {
    expect(stripControl('a\u0000b\u0007c\td\ne\u007f')).toBe('abc\td\ne');
  });
  it('menjaga huruf non-ASCII', () => {
    expect(stripControl('π ≈ 3,14 ✓')).toBe('π ≈ 3,14 ✓');
  });
});
