/**
 * Two real browsers with the real server between them, for every test of the ten chapters for two. The second browser joins
 * through this computer's network address, as the other Mac would.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { networkInterfaces, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = await import('playwright').catch(() => createRequire(join(process.execPath, '../../lib/node_modules/x.js'))('playwright'));
const root = fileURLToPath(new URL('../..', import.meta.url)), shots = process.env.SHOTS, saves = mkdtempSync(join(tmpdir(), 'twins-')), PORT = Number(process.env.PORT ?? 5190 + Math.floor(Math.random() * 300)); if (shots) mkdirSync(shots, { recursive: true });
export const lan = Object.values(networkInterfaces()).flat().find((a) => a.family === 'IPv4' && !a.internal)?.address ?? '127.0.0.1', args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
export const results = [], errors = [], check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  (${detail})`}`); }, pause = (ms) => new Promise((r) => setTimeout(r, ms));
let server; export const serve = async () => { server = spawn(process.execPath, ['dist-server/main.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), TWIN_SOULS_SAVES: saves }, stdio: ['ignore', 'pipe', 'inherit'] }); server.stdout.on('data', (d) => { if (/came apart/.test(d)) { errors.push(String(d).trim()); console.log(String(d).trim()); } }); await new Promise((r) => server.stdout.once('data', r)); };
export const halt = () => new Promise((r) => { server.once('exit', r); server.kill('SIGTERM'); });
process.on('exit', () => server.kill()); process.on('SIGTERM', () => process.exit(1)); await serve();
const direct = [process.env.no_proxy ?? process.env.NO_PROXY, lan].filter(Boolean).join(','), browser = await chromium.launch({ args, env: { ...process.env, NO_PROXY: direct, no_proxy: direct } });

export async function dress(page) { await page.waitForFunction(() => window.game?.engine && window.wire?.welcome, null, { timeout: 90000 }); for (const f of ['driver', 'helpers', 'twin-driver']) await page.addScriptTag({ path: join(root, `tests/e2e/${f}.js`) }); }
async function open(name, host) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage();
  await page.addInitScript(() => { if (!localStorage.getItem('twin-souls.settings')) localStorage.setItem('twin-souls.settings', JSON.stringify({ quality: 'low', look: 2, volume: 0 })); });
  page.on('pageerror', (e) => { errors.push(`[${name}] ${e.stack?.slice(0, 700)}`); console.log(errors.at(-1)); }); page.on('console', (m) => { if (/ERR_CONNECTION|WebSocket connection|net::/.test(m.text())) return; if (m.type() === 'error' || /Put right/.test(m.text())) { errors.push(`[${name}] ${m.text().slice(0, 400)}`); console.log(errors.at(-1)); } });
  await page.goto(`http://${host}:${PORT}/twins.html?debug`); await dress(page); return page;
}
export const state = (p) => p.evaluate(() => ({ status: wire.status, room: wire.room, epoch: pact.epoch, mode: game.state.mode, deed: game.deed?.key, queue: pact.queue.length, busy: [!!D.busy, !!D.held, !!D.steer, !!D.halt],  at: D.pos(), menu: document.querySelector('.menu.on')?.innerText.slice(0, 120), text: D.text().slice(0, 160), mended: game.mended, open: [...pact.open.keys()] }));
export const until = async (p, what, f, arg, timeout = 40000) => { try { await p.waitForFunction(f, arg, { timeout, polling: 50 }); return true; } catch { check(`waited for: ${what}`, false, JSON.stringify(await state(p))); return false; } };
export const button = (p, text) => p.locator('.menu.on button', { hasText: text }).first().click();
export const shot = async (p, name) => { if (!shots) return; await p.evaluate(async () => { await Promise.race([game.scene.whenReadyAsync(), D.real(4000)]); D.halt = true; D.render(); D.render(); }); await p.screenshot({ path: join(shots, `${name}.jpg`), type: 'jpeg', quality: 85 }); await p.evaluate(() => { D.halt = false; }); };

export const a = await open('Kael', 'localhost'), b = await open('Umbra', lan), ev = (f, x) => a.evaluate(f, x);
/** Both know the same about the story, wherever they are standing. */
export const alike = async (when) => { await ev(() => D.settled(100)); await pause(150); const [x, y] = await Promise.all([a, b].map((p) => p.evaluate(() => game.digest))); let i = 0; while (i < x.length && x[i] === y[i]) i++; check(`Both games are the same ${when}`, x === y, x === y ? '' : `${x.slice(i - 80, i + 60)}  /  ${y.slice(i - 80, i + 60)}`); };
/** Begins a chapter from the lobby, on both sides. */
export async function begin(chapter) {
  for (const p of [a, b]) await until(p, 'lobby', () => !!document.querySelector('[data-hero]'));
  if (chapter > 1) { await button(a, 'Choose a chapter'); await a.locator('.menu.on .cards button').nth(chapter - 1).click(); if (await a.locator('.menu.on button', { hasText: 'Begin again' }).count()) await button(a, 'Begin again'); await until(a, 'plan', (c) => wire.room.plan.chapter === c && !!document.querySelector('[data-hero]'), chapter); }
  await a.locator('.menu.on button.first').click(); await until(b, 'the other is ready', () => wire.friend.ready); await b.locator('.menu.on button.first').click();
  for (const p of [a, b]) await until(p, 'the game', () => pact.epoch > 0 && ['explore', 'dialogue'].includes(game.state.mode) && wire.playing);
  for (const p of [a, b]) await p.evaluate(() => game.director.clear()); // The first picture of the chapter.
  void b.evaluate(() => { void D.playAlong(); }); void a.evaluate(() => { D.alone = true; void D.playAlong(); });
}
/** Kael's page has been closed and opened again, and finds its place by itself. */
export async function returned() { await dress(a); await until(a, 'back in the game', () => pact.epoch > 0 && wire.playing && game.state.mode === 'explore'); await ev(() => { D.alone = true; void D.playAlong(); D.prepare(); }); }
/** Umbra's player does something of their own, and Kael's plays along. */
export const she = async (f, x) => { await ev(() => { D.alone = false; }); await b.evaluate(() => { D.busy = D.alone = true; }); const r = await b.evaluate(f, x); await b.evaluate(() => { D.busy = D.alone = false; }); await ev(() => { D.alone = true; }); return r; };

// If nothing has been heard for a while, say where both are.
let spoken = Date.now(); const log = console.log; console.log = (...x) => { spoken = Date.now(); log(...x); };
const watch = setInterval(async () => { if (Date.now() - spoken < 25000) return; for (const p of [a, b]) console.log(`      ... ${JSON.stringify(await state(p).catch(String)).slice(0, 900)}`); }, 5000);

/** Closes everything. */
export async function finish() { clearInterval(watch); await browser.close(); await halt(); rmSync(saves, { recursive: true, force: true }); }
