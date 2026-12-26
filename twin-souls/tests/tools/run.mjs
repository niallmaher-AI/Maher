/** Runs a TypeScript file from this folder: node tests/tools/run.mjs print-fights.ts */
import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try { await server.ssrLoadModule(`/tests/tools/${process.argv[2]}`); } finally { await server.close(); }
