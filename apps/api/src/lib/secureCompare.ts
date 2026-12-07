import { createHash, timingSafeEqual } from 'node:crypto';

/** Bandingkan dua string dalam waktu tetap (lewat hash, panjang boleh beda). */
export function secureEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}
