import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/** Token acak, base64url. 32 byte = 256 bit = 43 karakter. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function sha256(value: string | Buffer): Buffer {
  return createHash('sha256').update(value).digest();
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Kode 6 digit dari CSPRNG, dilengkapi nol di depan. */
export function randomCode(length = 6): string {
  return randomInt(0, 10 ** length).toString().padStart(length, '0');
}

/** HMAC-SHA256(pepper, id || kode). Mengikat kode ke satu tantangan. */
export function codeHmac(pepper: string, challengeId: string, code: string): Buffer {
  return createHmac('sha256', pepper).update(challengeId).update(code).digest();
}

/** Banding waktu-tetap. Panjang beda -> false. */
export function bufferEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}
