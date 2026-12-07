import { defineConfig } from 'vitest/config';

// Tes untuk skrip pagar dan aturan ESLint kustom (akar repo).
export default defineConfig({
  test: {
    include: ['scripts/**/*.test.{ts,mjs}', 'tools/**/*.test.{ts,mjs}'],
    environment: 'node',
  },
});
