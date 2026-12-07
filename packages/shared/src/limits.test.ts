import { describe, expect, it } from 'vitest';
import { AUTH_LIMITS, LIMITS } from './limits';

describe('limits', () => {
  it('semua batas angka positif', () => {
    for (const v of Object.values(LIMITS)) expect(v).toBeGreaterThan(0);
    for (const v of Object.values(AUTH_LIMITS)) expect(v).toBeGreaterThan(0);
  });

  it('tebakan kode: 5 x 10 per jam jauh di bawah ruang 1.000.000', () => {
    const perHour = AUTH_LIMITS.codeMaxAttempts * AUTH_LIMITS.challengesPerEmailPerHour;
    expect(perHour).toBeLessThanOrEqual(50);
  });
});
