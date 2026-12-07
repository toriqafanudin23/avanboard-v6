import { isIPv4, isIPv6 } from 'node:net';

function expandIPv6(ip: string): string[] | null {
  const noZone = ip.split('%')[0] ?? ip;
  const halves = noZone.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves[1] ? halves[1].split(':') : [];
  const missing = 8 - head.length - tail.length;
  if (halves.length === 1 ? head.length !== 8 : missing < 0) return null;
  const all = halves.length === 1 ? head : [...head, ...Array<string>(missing).fill('0'), ...tail];
  return all.map((h) => h.toLowerCase().replace(/^0+(?=.)/, ''));
}

/**
 * Potong IP jadi awalan untuk catatan perangkat: IPv4 -> /24, IPv6 -> /64.
 * Tidak menyimpan alamat penuh (privasi).
 */
export function ipPrefix(ip: string | undefined): string | null {
  if (!ip) return null;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  const addr = mapped?.[1] ?? ip;
  if (isIPv4(addr)) {
    const [a, b, c] = addr.split('.');
    return `${a}.${b}.${c}.0/24`;
  }
  if (isIPv6(addr)) {
    const parts = expandIPv6(addr);
    return parts ? `${parts.slice(0, 4).join(':')}::/64` : null;
  }
  return null;
}
