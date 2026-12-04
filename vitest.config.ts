import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    testTimeout: 15000,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{ts,tsx}', 'server.ts'],
      exclude: [
        'src/main.tsx',
        'src/types.ts',
        'src/assets/**',
        'src/db/schema.ts',
        'src/db/index.ts',
        'src/lib/firebase.ts',
        'src/lib/firebase-admin.ts',
      ],
    },
  },
});
