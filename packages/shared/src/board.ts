import { z } from 'zod';
import { BOARD_SCHEMA_VERSION, LIMITS } from './limits';
import { stripControl } from './text';

const coord = z.number().min(-LIMITS.coordMax).max(LIMITS.coordMax);
const size = z.number().positive().max(LIMITS.coordMax);
const id = z.string().min(1).max(64);
const color = z.string().min(1).max(32);

const cleanText = (max: number) => z.string().max(max).transform(stripControl);

/** Titik goresan: [x, y, tekanan 0..1] */
const point = z.tuple([coord, coord, z.number().min(0).max(1)]);

export const strokeItem = z.object({
  id,
  type: z.literal('stroke'),
  tool: z.enum(['pen', 'highlighter']),
  color,
  width: z.number().positive().max(200),
  points: z.array(point).min(1).max(LIMITS.pointsPerStroke),
});

export const shapeItem = z.object({
  id,
  type: z.literal('shape'),
  kind: z.enum(['line', 'arrow', 'rect', 'ellipse', 'triangle']),
  x: coord,
  y: coord,
  w: z.number().min(-LIMITS.coordMax).max(LIMITS.coordMax),
  h: z.number().min(-LIMITS.coordMax).max(LIMITS.coordMax),
  color,
  width: z.number().positive().max(200),
  fill: color.optional(),
});

export const latexItem = z.object({
  id,
  type: z.literal('latex'),
  x: coord,
  y: coord,
  source: cleanText(LIMITS.latexMax),
  size: z.number().positive().max(400),
  color: color.optional(),
});

export const graphItem = z.object({
  id,
  type: z.literal('graph'),
  x: coord,
  y: coord,
  w: size,
  h: size,
  exprs: z.array(cleanText(LIMITS.graphExprMax)).max(LIMITS.graphExprCount),
});

export const embedItem = z.object({
  id,
  type: z.literal('embed'),
  embedId: z.string().uuid(),
  x: coord,
  y: coord,
  w: size,
  h: size,
});

export const item = z.discriminatedUnion('type', [
  strokeItem,
  shapeItem,
  latexItem,
  graphItem,
  embedItem,
]);

export const pageItems = z.array(item).max(LIMITS.itemsPerPage);

export const page = z.object({
  id: z.string().uuid(),
  position: z.number().int().min(0).max(LIMITS.pagesPerBoard - 1),
  version: z.number().int().min(1),
  items: pageItems,
});

export const boardTitle = cleanText(LIMITS.titleMax).pipe(z.string().min(1));

export const boardMeta = z.object({
  id: z.string().uuid(),
  title: boardTitle,
  schemaVersion: z.literal(BOARD_SCHEMA_VERSION),
  allowCopy: z.boolean(),
  updatedAt: z.string(),
});

/** Isi PUT halaman. Versi dasar dikirim lewat header If-Match. */
export const savePageBody = z.object({ items: pageItems });

export type Item = z.infer<typeof item>;
export type Page = z.infer<typeof page>;
export type BoardMeta = z.infer<typeof boardMeta>;
