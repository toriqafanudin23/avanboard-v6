// Pagar CSS (rencana 7.6). Gagal (exit 1) bila ada pelanggaran.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkCssFiles, checkCssImports, checkCssSource } from './lib/rules.mjs';
import { walk } from './lib/walk.mjs';

const SRC = join(import.meta.dirname, '..', 'apps', 'web', 'src');
if (!existsSync(SRC)) {
  console.log('check-css: apps/web/src belum ada, dilewati.');
  process.exit(0);
}

const files = walk(SRC);
const errors = [...checkCssFiles(files)];

const appCss = join(SRC, 'styles', 'app.css');
if (!existsSync(appCss)) errors.push('styles/app.css tidak ditemukan');
else errors.push(...checkCssSource('styles/app.css', readFileSync(appCss, 'utf8')));

for (const f of files.filter((x) => /\.(ts|tsx)$/.test(x))) {
  errors.push(...checkCssImports(f, readFileSync(join(SRC, f), 'utf8')));
}

if (errors.length) {
  console.error(`check-css: ${errors.length} pelanggaran\n` + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}
console.log('check-css: bersih');
