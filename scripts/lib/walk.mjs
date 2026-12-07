import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SKIP = new Set(['node_modules', 'dist', '.vercel', 'coverage', '.git', 'playwright-report', 'test-results']);

/** Daftar semua berkas di bawah `root` (path relatif, pemisah `/`). */
export function walk(root, dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(root, full, out);
    else out.push(relative(root, full).replaceAll('\\', '/'));
  }
  return out;
}
