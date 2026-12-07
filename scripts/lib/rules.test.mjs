import { describe, expect, it } from 'vitest';
import {
  checkCssFiles,
  checkCssImports,
  checkCssSource,
  checkDuplicateNames,
  checkLineCounts,
} from './rules.mjs';

const OK = `@import 'tailwindcss';
/* #fff di komentar boleh */
@theme { --color-brand: #f9e000; }
:root { --tone-paper: #fff; }
[data-tone='dark'] { --tone-paper: #000; }
@custom-variant coarse (@media (pointer: coarse));
@utility hit-target { min-width: 2.75rem; }
`;

describe('checkCssSource', () => {
  it('menerima app.css yang rapi', () => {
    expect(checkCssSource('app.css', OK)).toEqual([]);
  });
  it('menolak !important, @apply, z-index angka, @layer buatan', () => {
    const bad = `${OK}.a { color: red !important; z-index: 40; }\n.b { @apply p-2; }\n@layer boost-2 { .c { top: 0; } }`;
    const errs = checkCssSource('app.css', bad).join('\n');
    expect(errs).toMatch(/!important/);
    expect(errs).toMatch(/z-index/);
    expect(errs).toMatch(/@apply/);
    expect(errs).toMatch(/@layer/);
  });
  it('menolak warna di luar @theme dan token tema', () => {
    const errs = checkCssSource('app.css', `${OK}.x { color: #123456; }`);
    expect(errs.join()).toMatch(/warna di luar/);
  });
  it('melaporkan nomor baris yang benar', () => {
    const errs = checkCssSource('app.css', `${OK}.x { color: #123456; }`);
    expect(errs[0]).toMatch(/^app\.css:8:/);
  });
});

describe('checkCssFiles / checkCssImports', () => {
  it('hanya styles/app.css yang boleh', () => {
    expect(checkCssFiles(['styles/app.css', 'a.tsx'])).toEqual([]);
    expect(checkCssFiles(['components/dialog.css'])).toHaveLength(1);
  });
  it('impor CSS: app.css dan vendor boleh, lainnya tidak', () => {
    const src = `import './styles/app.css';\nimport 'katex/dist/katex.min.css';\nimport './old.css';`;
    expect(checkCssImports('main.tsx', src)).toEqual(['main.tsx: impor CSS tidak boleh: ./old.css']);
  });
});

describe('struktur', () => {
  it('mendeteksi nama berkas kembar, mengabaikan index', () => {
    expect(checkDuplicateNames(['a/index.ts', 'b/index.ts', 'a/x.ts', 'b/y.ts'])).toEqual([]);
    expect(checkDuplicateNames(['a/dialog.tsx', 'b/dialog.tsx'])).toHaveLength(1);
  });
  it('menandai berkas > 500 baris', () => {
    expect(checkLineCounts([{ file: 'a', lines: 501 }, { file: 'b', lines: 500 }])).toHaveLength(1);
  });
});
