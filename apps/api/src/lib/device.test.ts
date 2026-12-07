import { describe, expect, it } from 'vitest';
import { describeDevice } from './device';

describe('describeDevice', () => {
  const chromeAndroid = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
  it('menyebut peramban dan sistem, sesuai bahasa', () => {
    expect(describeDevice(chromeAndroid, 'id')).toBe('Chrome di Android');
    expect(describeDevice(chromeAndroid, 'en')).toBe('Chrome on Android');
  });
  it('Edge dikenali sebelum Chrome', () => {
    expect(describeDevice('Mozilla/5.0 (Windows NT 10.0) Chrome/120 Edg/120', 'en')).toBe('Edge on Windows');
  });
  it('tanpa UA -> teks cadangan', () => {
    expect(describeDevice(undefined, 'id')).toBe('perangkat tidak dikenal');
    expect(describeDevice('', 'en')).toBe('unknown device');
  });
});
