import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError } from './errors';

/** Validasi masukan dengan skema shared. Gagal -> 400 VALIDATION. */
export function parseWith<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw new AppError(400, 'VALIDATION', 'Data tidak sah.');
  return result.data;
}

/** Ganti `req.body` dengan hasil validasi (sudah dinormalisasi). Dipasang sebelum pembatas laju per isi. */
export function validateBody<S extends z.ZodType>(schema: S): RequestHandler {
  return (req, _res, next) => {
    req.body = parseWith(schema, req.body);
    next();
  };
}
