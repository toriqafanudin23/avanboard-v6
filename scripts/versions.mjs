// Periksa bahwa setiap versi terkunci di package.json benar-benar ada di npm.
//   npm run versions            laporkan versi yang tidak ada
//   npm run versions -- --fix   ganti yang tidak ada dengan versi terbaru
//   npm run versions -- --latest  juga tampilkan yang punya versi lebih baru
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const FILES = [
  'package.json',
  'apps/web/package.json',
  'apps/api/package.json',
  'packages/shared/package.json',
];
const fix = process.argv.includes('--fix');
const showLatest = process.argv.includes('--latest');

const npmView = (spec) => {
  try {
    return execFileSync('npm', ['view', spec, 'version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      shell: process.platform === 'win32',
    }).trim();
  } catch {
    return '';
  }
};

let bad = 0;
for (const rel of FILES) {
  const path = join(ROOT, rel);
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    continue;
  }
  let changed = false;
  for (const field of ['dependencies', 'devDependencies']) {
    for (const [name, ver] of Object.entries(pkg[field] ?? {})) {
      if (name.startsWith('@avanboard/')) continue;
      const exact = npmView(`${name}@${ver}`).split('\n').pop();
      if (!exact) {
        const latest = npmView(name);
        bad++;
        console.log(`TIDAK ADA  ${rel}: ${name}@${ver}  (terbaru: ${latest || '?'})`);
        if (fix && latest) {
          pkg[field][name] = latest;
          changed = true;
        }
      } else if (showLatest) {
        const latest = npmView(name);
        if (latest && latest !== ver) console.log(`lebih baru ${rel}: ${name} ${ver} -> ${latest}`);
      }
    }
  }
  if (changed) writeFileSync(path, JSON.stringify(pkg, null, 2) + '\n');
}
console.log(bad ? `${bad} versi bermasalah${fix ? ' (sudah diganti, jalankan npm install)' : ''}` : 'semua versi ada');
process.exit(bad && !fix ? 1 : 0);
