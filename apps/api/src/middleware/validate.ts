import type { z } from 'zod';
import { AppError } from './errors';

/** Validasi masukan dengan skema shared. Gagal -> 400 VALIDATION. */
export function parseWith<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw new AppError(400, 'VALIDATION', 'Data tidak sah.');
  return result.data;
}
