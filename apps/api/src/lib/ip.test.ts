import { describe, expect, it } from 'vitest';
import { ipPrefix } from './ip';

describe('ipPrefix', () => {
  it('IPv4 -> /24', () => {
    expect(ipPrefix('203.0.113.77')).toBe('203.0.113.0/24');
  });
  it('IPv4 terpetakan IPv6 -> /24', () => {
    expect(ipPrefix('::ffff:10.1.2.3')).toBe('10.1.2.0/24');
  });
  it('IPv6 -> /64, juga bentuk dipendekkan', () => {
    expect(ipPrefix('2001:db8:1:2:3:4:5:6')).toBe('2001:db8:1:2::/64');
    expect(ipPrefix('2001:db8::1')).toBe('2001:db8:0:0::/64');
  });
  it('tidak sah atau kosong -> null', () => {
    expect(ipPrefix('bukan-ip')).toBeNull();
    expect(ipPrefix(undefined)).toBeNull();
  });
});
