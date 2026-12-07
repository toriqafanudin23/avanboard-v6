import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import type { Logger } from '../lib/logger';

/** Galat yang aman ditampilkan ke klien. Kode stabil, pesan boleh berubah. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly headers: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'Tidak ditemukan.'));
};

interface BodyParserError extends Error {
  type?: string;
  status?: number;
}

/** Penangan galat tunggal. Bentuk respons: { error, code }. */
export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err: unknown, req, res, _next) => {
    let status = 500;
    let code = 'INTERNAL';
    let message = 'Terjadi kesalahan di server.';

    if (err instanceof AppError) {
      status = err.status;
      code = err.code;
      message = err.message;
      for (const [k, v] of Object.entries(err.headers)) res.setHeader(k, v);
    } else if (err instanceof ZodError) {
      status = 400;
      code = 'VALIDATION';
      message = 'Data tidak sah.';
    } else if (err instanceof Error) {
      const bp = err as BodyParserError;
      if (bp.type === 'entity.parse.failed') {
        status = 400;
        code = 'BAD_JSON';
        message = 'Isi permintaan bukan JSON yang sah.';
      } else if (bp.type === 'entity.too.large') {
        status = 413;
        code = 'TOO_LARGE';
        message = 'Isi permintaan terlalu besar.';
      }
    }

    if (status >= 500) {
      logger.error({ err, requestId: req.id, path: req.path }, 'galat tak tertangani');
    }
    if (res.headersSent) return;
    res.status(status).json({ error: message, code });
  };
}
