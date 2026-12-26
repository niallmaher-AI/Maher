// node tools/art/bake-sky.mjs <light.bin> <dusk.env>   Needs Playwright; see README.
import { createRequire } from 'node:module';
import { copyFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
const { chromium } = await import('playwright').catch(() => createRequire(join(process.execPath, '../../lib/node_modules/x.js'))('playwright'));
const [, , input, output] = process.argv, temp = 'tools/art/light.tmp.bin'; copyFileSync(input, temp);
const server = await createServer({ server: { port: 4188 }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage();
page.on('console', (m) => console.log(m.text())); page.on('pageerror', (e) => console.log(e.message));
try {
  await page.goto('http://localhost:4188/tools/art/bake-sky.html'); await page.waitForFunction(() => window.ready);
  writeFileSync(output, Buffer.from(await page.evaluate(() => window.bake('/tools/art/light.tmp.bin'))));
} finally { rmSync(temp); await browser.close(); await server.close(); }
