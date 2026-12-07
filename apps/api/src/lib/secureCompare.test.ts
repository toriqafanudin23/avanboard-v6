import { describe, expect, it } from 'vitest';
import { secureEqual } from './secureCompare';

describe('secureEqual', () => {
  it('sama dan beda', () => {
    expect(secureEqual('abc', 'abc')).toBe(true);
    expect(secureEqual('abc', 'abd')).toBe(false);
    expect(secureEqual('abc', 'abcd')).toBe(false);
    expect(secureEqual('', '')).toBe(true);
  });
});
