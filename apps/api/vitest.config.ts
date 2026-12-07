import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // Tes yang butuh Postgres sungguhan aktif bila TEST_DATABASE_URL diisi (CI mengisinya).
    testTimeout: 15_000,
  },
});
