import { defineConfig } from 'vite';

/** Builds the program for the host Mac (src/coop/server/) into dist-server/. The game itself is built by vite.config.ts. */
export default defineConfig({ publicDir: false, build: { ssr: 'src/coop/server/main.ts', outDir: 'dist-server', target: 'node22', emptyOutDir: true } });
