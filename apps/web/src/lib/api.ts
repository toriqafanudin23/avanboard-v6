import type { z } from 'zod';

/** Galat dari API (bentuk { error, code }) atau jaringan (status 0, code NETWORK). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra: { attemptsLeft?: number; retryAfter?: number } = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface Options<S extends z.ZodType | undefined> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Skema shared untuk memeriksa jawaban. Tanpa skema, jawaban tidak dipakai. */
  schema?: S;
  signal?: AbortSignal;
}

/**
 * Satu pintu ke API. Satu asal, cookie ikut otomatis (same-origin).
 * Jawaban divalidasi dengan skema shared; bentuk tak cocok -> ApiError BAD_RESPONSE.
 */
export async function api<S extends z.ZodType | undefined = undefined>(
  path: string,
  opts: Options<S> = {},
): Promise<S extends z.ZodType ? z.output<S> : undefined> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: opts.method ?? 'GET',
      headers: opts.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      credentials: 'same-origin',
      signal: opts.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK', 'Tidak bisa menghubungi server.');
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    data = undefined;
  }

  if (!res.ok) {
    const d = (data ?? {}) as { error?: unknown; code?: unknown; attemptsLeft?: unknown };
    const retry = Number(res.headers.get('Retry-After'));
    throw new ApiError(
      res.status,
      typeof d.code === 'string' ? d.code : 'UNKNOWN',
      typeof d.error === 'string' ? d.error : 'Terjadi kesalahan.',
      {
        attemptsLeft: typeof d.attemptsLeft === 'number' ? d.attemptsLeft : undefined,
        retryAfter: Number.isFinite(retry) && retry > 0 ? retry : undefined,
      },
    );
  }

  if (!opts.schema) return undefined as never;
  const parsed = opts.schema.safeParse(data);
  if (!parsed.success) throw new ApiError(res.status, 'BAD_RESPONSE', 'Jawaban server tidak dikenal.');
  return parsed.data as never;
}
