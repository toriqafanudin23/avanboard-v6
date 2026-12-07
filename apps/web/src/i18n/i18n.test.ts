import { describe, expect, it } from 'vitest';
import { en } from './en';
import { id } from './id';

const keys = (obj: object, prefix = ''): string[] =>
  Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

describe('i18n', () => {
  it('id dan en punya kunci yang sama', () => {
    expect(keys(en).sort()).toEqual(keys(id).sort());
  });
  it('tidak ada teks kosong', () => {
    for (const lang of [id, en]) {
      for (const k of keys(lang)) {
        const v = k.split('.').reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], lang);
        expect(String(v).trim().length, k).toBeGreaterThan(0);
      }
    }
  });
});
