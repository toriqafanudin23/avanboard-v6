// Pagar struktur: nama berkas kembar dan berkas terlalu panjang (> 500 baris).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkDuplicateNames, checkLineCounts } from './lib/rules.mjs';
import { walk } from './lib/walk.mjs';

const ROOT = join(import.meta.dirname, '..');
const ROOTS = ['apps/web/src', 'apps/api/src', 'packages/shared/src'];
const errors = [];

for (const r of ROOTS) {
  let files;
  try {
    files = walk(join(ROOT, r));
  } catch {
    continue;
  }
  const code = files.filter((f) => /\.(ts|tsx|css)$/.test(f) && !/\.test\./.test(f));
  errors.push(...checkDuplicateNames(code).map((e) => `${r}: ${e}`));
  const entries = code.map((f) => ({
    file: `${r}/${f}`,
    lines: readFileSync(join(ROOT, r, f), 'utf8').split('\n').length,
  }));
  errors.push(...checkLineCounts(entries));
}

if (errors.length) {
  console.error(`check-structure: ${errors.length} pelanggaran\n` + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}
console.log('check-structure: bersih');
