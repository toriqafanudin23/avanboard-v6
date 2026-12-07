import js from '@eslint/js';
import betterTailwind from 'eslint-plugin-better-tailwindcss';
import reactHooks from 'eslint-plugin-react-hooks';
import security from 'eslint-plugin-security';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import avan from './tools/eslint-plugin-avan/index.js';

const TS = ['**/*.{ts,tsx}'];
const scopeTs = (configs) => configs.map((c) => ({ ...c, files: TS }));

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.vercel/**',
      '**/coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
    ],
  },
  js.configs.recommended,
  ...scopeTs(tseslint.configs.recommended),
  security.configs.recommended,
  {
    rules: {
      'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      // Terlalu banyak positif palsu; tetap tampil sebagai peringatan.
      'security/detect-object-injection': 'warn',
    },
  },
  {
    files: TS,
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },

  // Web: React, Tailwind satu sumber
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser } },
    plugins: { 'react-hooks': reactHooks, avan, 'better-tailwindcss': betterTailwind },
    settings: {
      'better-tailwindcss': { entryPoint: 'apps/web/src/styles/app.css' },
    },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'avan/style-css-vars-only': 'error',
      'avan/no-arbitrary-values': 'error',
      'better-tailwindcss/no-conflicting-classes': 'error',
      'better-tailwindcss/no-unregistered-classes': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
          message: 'dangerouslySetInnerHTML hanya boleh di komponen <Math> (src/ui/Math.tsx).',
        },
      ],
    },
  },
  {
    files: ['apps/web/src/ui/Math.tsx'],
    rules: { 'no-restricted-syntax': 'off' },
  },

  // API: stateless, tanpa proses latar
  {
    files: ['apps/api/**/*.ts'],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.name="setInterval"]',
          message: 'Tidak ada setInterval di backend (stateless, tanpa pekerja latar).',
        },
      ],
      'no-restricted-imports': [
        'error',
        { paths: ['child_process', 'node:child_process'] },
      ],
    },
  },

  // Skrip, perkakas, dan konfigurasi: Node biasa
  {
    files: ['scripts/**', 'tools/**', '*.config.{js,ts}', 'apps/*/*.config.ts'],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'security/detect-non-literal-fs-filename': 'off', 'no-restricted-imports': 'off' },
  },
  {
    files: ['**/*.test.{ts,tsx,mjs}', '**/e2e/**'],
    rules: { 'max-lines': 'off', 'security/detect-object-injection': 'off' },
  },
];
