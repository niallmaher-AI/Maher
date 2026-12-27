import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths let the built game run from any folder, not just a site root.
  base: './',
  // Two pages: the game for one player, and the game for two (see src/coop/).
  build: { target: 'es2022', chunkSizeWarningLimit: 8000, rollupOptions: { input: ['index.html', 'coop.html'] } },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
