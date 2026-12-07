/** Daftar peristiwa kustom TETAP. Tanpa isi papan, email, nama, atau id. */
export const ANALYTICS_EVENTS = [
  'login_success',
  'board_created',
  'share_enabled',
  'export_done',
] as const;

export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];
