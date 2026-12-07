import { describe, expect, it } from 'vitest';
import { embedProvider } from './embed';

describe('embedProvider', () => {
  it('menerima host daftar putih lewat https', () => {
    expect(embedProvider('https://www.youtube.com/watch?v=abc')).toBe('youtube');
    expect(embedProvider('https://player.vimeo.com/video/1')).toBe('vimeo');
    expect(embedProvider('https://drive.google.com/file/d/x/view')).toBe('gdrive');
  });

  it('menolak http, host lain, kredensial, dan sampah', () => {
    expect(embedProvider('http://www.youtube.com/watch?v=abc')).toBeNull();
    expect(embedProvider('https://evil.example/yt')).toBeNull();
    expect(embedProvider('https://www.youtube.com@evil.example/')).toBeNull();
    expect(embedProvider('https://youtube.com.evil.example/')).toBeNull();
    expect(embedProvider('javascript:alert(1)')).toBeNull();
    expect(embedProvider('bukan url')).toBeNull();
  });
});
