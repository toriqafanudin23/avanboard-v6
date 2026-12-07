import type { RequestHandler } from 'express';

/** Jawaban API bersifat pribadi: jangan di-cache CDN atau peramban. */
export const noStore: RequestHandler = (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
};
