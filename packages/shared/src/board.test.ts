import { describe, expect, it } from 'vitest';
import { LIMITS } from './limits';
import { item, pageItems, savePageBody } from './board';

const stroke = (n: number) => ({
  id: 's1',
  type: 'stroke' as const,
  tool: 'pen' as const,
  color: 'ink',
  width: 2,
  points: Array.from({ length: n }, (_, i) => [i, i, 0.5] as [number, number, number]),
});

describe('board schema', () => {
  it('menerima goresan sah', () => {
    expect(item.safeParse(stroke(3)).success).toBe(true);
  });

  it('menolak koordinat NaN, Infinity, dan di luar rentang', () => {
    const bad = (x: number) => ({ ...stroke(1), points: [[x, 0, 0.5]] });
    expect(item.safeParse(bad(NaN)).success).toBe(false);
    expect(item.safeParse(bad(Infinity)).success).toBe(false);
    expect(item.safeParse(bad(LIMITS.coordMax + 1)).success).toBe(false);
  });

  it('menolak goresan terlalu panjang', () => {
    expect(item.safeParse(stroke(LIMITS.pointsPerStroke + 1)).success).toBe(false);
  });

  it('membuang karakter kontrol di LaTeX', () => {
    const r = item.parse({
      id: 'l1', type: 'latex', x: 0, y: 0, size: 24, source: 'x\u0000^2',
    });
    expect(r.type === 'latex' && r.source).toBe('x^2');
  });

  it('menolak tipe item tak dikenal', () => {
    expect(item.safeParse({ id: 'z', type: 'script', x: 0, y: 0 }).success).toBe(false);
  });

  it('menolak halaman melebihi batas item', () => {
    const many = Array.from({ length: LIMITS.itemsPerPage + 1 }, () => stroke(1));
    expect(pageItems.safeParse(many).success).toBe(false);
  });

  it('badan simpan halaman membutuhkan items', () => {
    expect(savePageBody.safeParse({}).success).toBe(false);
    expect(savePageBody.safeParse({ items: [] }).success).toBe(true);
  });
});
