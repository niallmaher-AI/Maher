import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths let the built game run from any folder, not just a site root.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 8000 },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
