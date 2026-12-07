/** Batas data. Satu sumber untuk web dan api. Titik awal; ukur di Fase 3. */
export const LIMITS = {
  itemsPerPage: 10_000,
  pointsPerStroke: 4_000,
  pageBytes: 2 * 1024 * 1024,
  pagesPerBoard: 100,
  coordMax: 10_000_000,
  titleMax: 120,
  labelMax: 200,
  latexMax: 2_000,
  graphExprMax: 200,
  graphExprCount: 8,
  nameMax: 80,
  emailMax: 254,
  imageBytes: 1 * 1024 * 1024,
  pdfBytes: 5 * 1024 * 1024,
  assetsPerBoard: 20,
  assetBytesPerBoard: 50 * 1024 * 1024,
  boardsPerUser: 200,
  invitesPerBoard: 50,
} as const;

export const AUTH_LIMITS = {
  codeLength: 6,
  codeMaxAttempts: 5,
  challengeTtlMinutes: 10,
  resendCooldownSeconds: 60,
  challengesPerEmailPerHour: 10,
  challengesPerIpPerHour: 20,
  sessionSlidingDays: 30,
  sessionAbsoluteDays: 90,
  /** Tebakan kode dan buka tautan per IP per jam (di luar batas per tantangan). */
  verifyCodePerIpPerHour: 30,
  verifyLinkPerIpPerHour: 30,
  peekLinkPerIpPerHour: 60,
  /** Sesi hanya diperpanjang bila terakhir dilihat lebih lama dari ini. */
  sessionTouchMinutes: 60,
} as const;

export const BOARD_SCHEMA_VERSION = 1 as const;
