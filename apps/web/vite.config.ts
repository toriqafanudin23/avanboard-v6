import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Satu sumber CSP: vercel.json. `vite preview` memakai header yang sama,
// sehingga uji e2e memeriksa CSP yang sebenarnya.
function previewHeaders(): Record<string, string> {
  try {
    const raw = readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8');
    const config = JSON.parse(raw) as {
      headers?: { source: string; headers: { key: string; value: string }[] }[];
    };
    const all = config.headers?.find((h) => h.source === '/(.*)')?.headers ?? [];
    return Object.fromEntries(all.map((h) => [h.key, h.value]));
  } catch {
    return {};
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
  preview: { headers: previewHeaders() },
  build: { sourcemap: false, target: 'es2023' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
});
