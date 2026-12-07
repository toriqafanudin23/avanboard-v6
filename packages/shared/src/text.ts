/** Buang karakter kontrol (kecuali tab dan baris baru). */
export function stripControl(input: string): string {
  let out = '';
  for (const ch of input) {
    const c = ch.codePointAt(0) ?? 0;
    const isControl = (c < 32 && c !== 9 && c !== 10) || c === 127;
    if (!isControl) out += ch;
  }
  return out;
}
