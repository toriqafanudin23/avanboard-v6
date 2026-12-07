// Aturan pagar murni (tanpa I/O) supaya mudah dites. CLI ada di check-css.mjs
// dan check-structure.mjs.

const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/;
const ALLOWED_BLOCKS = [/^@theme\b/, /^:root\b/, /^\[data-tone[=\]]/];

/** Buang komentar CSS. Jumlah baris dijaga supaya nomor baris tetap benar. */
export function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

/** Pecah CSS menjadi aturan tingkat atas: { header, body, line }. */
export function topLevelRules(css) {
  const rules = [];
  const lineAt = (from) => {
    let j = from;
    while (j < css.length && /\s/.test(css[j])) j++;
    return css.slice(0, j).split('\n').length;
  };
  let depth = 0;
  let start = 0;
  let headerEnd = -1;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === '{') {
      if (depth === 0) headerEnd = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        rules.push({
          header: css.slice(start, headerEnd).trim(),
          body: css.slice(headerEnd + 1, i),
          line: lineAt(start),
        });
        start = i + 1;
      }
    } else if (ch === ';' && depth === 0) {
      rules.push({ header: css.slice(start, i).trim(), body: null, line: lineAt(start) });
      start = i + 1;
    }
  }
  return rules;
}

/** Periksa isi app.css. Kembalikan daftar galat berupa teks. */
export function checkCssSource(file, source) {
  const errors = [];
  const css = stripComments(source);
  const lines = css.split('\n');
  const report = (n, msg) => errors.push(`${file}:${n}: ${msg}`);

  lines.forEach((text, i) => {
    if (/!\s*important/i.test(text)) report(i + 1, 'tidak boleh memakai !important');
    if (/@apply\b/.test(text)) report(i + 1, 'tidak boleh memakai @apply');
    if (/z-index\s*:\s*-?\d/.test(text)) report(i + 1, 'z-index angka dilarang; pakai token --z-* lewat z-(--z-nama)');
    if (/^\s*@layer\b/.test(text)) report(i + 1, 'tidak boleh membuat @layer buatan; pakai urutan bawaan Tailwind');
  });

  for (const rule of topLevelRules(css)) {
    if (rule.body === null) continue;
    const allowed = ALLOWED_BLOCKS.some((re) => re.test(rule.header));
    if (allowed) continue;
    if (COLOR_RE.test(rule.body)) {
      report(rule.line, `warna di luar @theme/token tema (blok "${rule.header.slice(0, 40)}")`);
    }
  }
  return errors;
}

/** Hanya satu berkas CSS milik proyek: src/styles/app.css. `files` = path relatif ke src. */
export function checkCssFiles(files) {
  const errors = [];
  for (const f of files) {
    const norm = f.replaceAll('\\', '/');
    if (/\.(css|scss|sass|less|styl)$/.test(norm) && norm !== 'styles/app.css') {
      errors.push(`${norm}: hanya styles/app.css yang boleh ada (satu sumber gaya)`);
    }
  }
  return errors;
}

/** Impor CSS di TS/TSX: hanya app.css dan CSS vendor (paket npm). */
export function checkCssImports(file, source) {
  const errors = [];
  const re = /import\s+(?:[^'"]*?from\s+)?['"]([^'"]+\.css)['"]/g;
  let m;
  while ((m = re.exec(source))) {
    const spec = m[1];
    const isVendor = !spec.startsWith('.') && !spec.startsWith('@/');
    const isApp = /(^|\/)styles\/app\.css$/.test(spec);
    if (!isVendor && !isApp) errors.push(`${file}: impor CSS tidak boleh: ${spec}`);
  }
  return errors;
}

const IGNORE_DUP = new Set(['index.ts', 'index.tsx', 'index.mjs', 'index.js']);

/** Nama berkas kembar (selain index.*). `paths` = path relatif. */
export function checkDuplicateNames(paths) {
  const byName = new Map();
  for (const p of paths) {
    const name = p.split('/').pop();
    if (!name || IGNORE_DUP.has(name)) continue;
    const list = byName.get(name) ?? [];
    list.push(p);
    byName.set(name, list);
  }
  const errors = [];
  for (const [name, list] of byName) {
    if (list.length > 1) errors.push(`berkas kembar "${name}": ${list.join(', ')}`);
  }
  return errors;
}

/** Berkas > max baris dianggap galat. `entries` = [{ file, lines }]. */
export function checkLineCounts(entries, max = 500) {
  return entries
    .filter((e) => e.lines > max)
    .map((e) => `${e.file}: ${e.lines} baris (maksimum ${max}); pecah berkas`);
}
