/**
 * Plays the ten chapters for two in two real browsers, with the real server between them. The second browser joins through
 * this computer's network address, as the other Mac would. Kael's page is played by the test, and Umbra's plays along.
 *
 *   npm run build:all && node tests/e2e/twins.mjs [one two ...]
 *
 * Options: SHOTS=folder saves screenshots.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { networkInterfaces, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = await import('playwright').catch(() => createRequire(join(process.execPath, '../../lib/node_modules/x.js'))('playwright'));
const root = fileURLToPath(new URL('../..', import.meta.url)), shots = process.env.SHOTS, saves = mkdtempSync(join(tmpdir(), 'twins-')), PORT = Number(process.env.PORT ?? 5190); if (shots) mkdirSync(shots, { recursive: true });
const lan = Object.values(networkInterfaces()).flat().find((a) => a.family === 'IPv4' && !a.internal)?.address ?? '127.0.0.1', args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const results = [], errors = [], check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  (${detail})`}`); }, pause = (ms) => new Promise((r) => setTimeout(r, ms));
let server; const serve = async () => { server = spawn(process.execPath, ['dist-server/main.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), TWIN_SOULS_SAVES: saves }, stdio: ['ignore', 'pipe', 'inherit'] }); server.stdout.on('data', (d) => { if (/came apart/.test(d)) { errors.push(String(d).trim()); console.log(String(d).trim()); } }); await new Promise((r) => server.stdout.once('data', r)); };
const halt = () => new Promise((r) => { server.once('exit', r); server.kill('SIGTERM'); });
process.on('exit', () => server.kill()); process.on('SIGTERM', () => process.exit(1)); await serve();
const direct = [process.env.no_proxy ?? process.env.NO_PROXY, lan].filter(Boolean).join(','), browser = await chromium.launch({ args, env: { ...process.env, NO_PROXY: direct, no_proxy: direct } });

async function dress(page) { await page.waitForFunction(() => window.game?.engine && window.wire?.welcome, null, { timeout: 90000 }); for (const f of ['driver', 'helpers', 'twin-driver']) await page.addScriptTag({ path: join(root, `tests/e2e/${f}.js`) }); }
async function open(name, host) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage();
  await page.addInitScript(() => { if (!localStorage.getItem('twin-souls.settings')) localStorage.setItem('twin-souls.settings', JSON.stringify({ quality: 'low', look: 2, volume: 0 })); });
  page.on('pageerror', (e) => { errors.push(`[${name}] ${e.stack?.slice(0, 700)}`); console.log(errors.at(-1)); }); page.on('console', (m) => { if (/ERR_CONNECTION|WebSocket connection|net::/.test(m.text())) return; if (m.type() === 'error' || /Put right/.test(m.text())) { errors.push(`[${name}] ${m.text().slice(0, 400)}`); console.log(errors.at(-1)); } });
  await page.goto(`http://${host}:${PORT}/twins.html?debug`); await dress(page); return page;
}
const state = (p) => p.evaluate(() => ({ status: wire.status, room: wire.room, epoch: pact.epoch, mode: game.state.mode, deed: game.deed?.key, queue: pact.queue.length, at: D.pos(), menu: document.querySelector('.menu.on')?.innerText.slice(0, 120), text: D.text().slice(0, 160), mended: game.mended, open: [...pact.open.keys()] }));
const until = async (p, what, f, arg, timeout = 40000) => { try { await p.waitForFunction(f, arg, { timeout, polling: 50 }); return true; } catch { check(`waited for: ${what}`, false, JSON.stringify(await state(p))); return false; } };
const button = (p, text) => p.locator('.menu.on button', { hasText: text }).first().click();
const shot = async (p, name) => { if (!shots) return; await p.evaluate(async () => { await Promise.race([game.scene.whenReadyAsync(), D.real(4000)]); D.halt = true; D.render(); D.render(); }); await p.screenshot({ path: join(shots, `${name}.jpg`), type: 'jpeg', quality: 85 }); await p.evaluate(() => { D.halt = false; }); };

const a = await open('Kael', 'localhost'), b = await open('Umbra', lan), ev = (f, x) => a.evaluate(f, x);
const all = (list) => list.every((r) => r === 'ok'), bad = (list) => list.filter((r) => r !== 'ok').join('; ');
/** Both know the same about the story, wherever they are standing. */
const alike = async (when) => { await ev(() => D.settled(100)); await pause(150); const [x, y] = await Promise.all([a, b].map((p) => p.evaluate(() => game.digest))); let i = 0; while (i < x.length && x[i] === y[i]) i++; check(`Both games are the same ${when}`, x === y, x === y ? '' : `${x.slice(i - 80, i + 60)}  /  ${y.slice(i - 80, i + 60)}`); };
/** Begins a chapter from the lobby, on both sides. */
async function begin(chapter) {
  for (const p of [a, b]) await until(p, 'lobby', () => !!document.querySelector('[data-hero]'));
  if (chapter > 1) { await button(a, 'Choose a chapter'); await a.locator('.menu.on .cards button').nth(chapter - 1).click(); if (await a.locator('.menu.on button', { hasText: 'Begin again' }).count()) await button(a, 'Begin again'); await until(a, 'plan', (c) => wire.room.plan.chapter === c && !!document.querySelector('[data-hero]'), chapter); }
  await a.locator('.menu.on button.first').click(); await until(b, 'the other is ready', () => wire.friend.ready); await b.locator('.menu.on button.first').click();
  for (const p of [a, b]) await until(p, 'the game', () => pact.epoch > 0 && ['explore', 'dialogue'].includes(game.state.mode) && wire.playing);
  void b.evaluate(() => { void D.playAlong(); });
}

const RUNS = {
  async one() {
    await until(a, 'lobby', () => !!document.querySelector('[data-hero]')); await shot(a, '01-lobby');
    check('Both are in one session, the second through the network address', (await ev(() => wire.slot)) === 0 && (await b.evaluate(() => wire.slot)) === 1 && (await ev(() => wire.welcome.addresses[0])).includes(lan), lan);
    await b.locator('[data-hero=Kael]').click(); await until(b, 'exchange', () => wire.slot === 0); await a.locator('[data-hero=Kael]').click(); await until(a, 'exchange back', () => wire.slot === 0); check('Heroes can be exchanged', await b.evaluate(() => wire.slot) === 1);
    await begin(1); await ev(() => D.advance(1.5)); await shot(a, '02-gate-kael'); await shot(b, '02-gate-umbra');
    const v = await Promise.all([a, b].map((p) => p.evaluate(async () => { D.alone = true; const w = game.walkers[game.slot], z = w.z; D.key('keydown', 'KeyW'); await D.advance(1.5); D.key('keyup', 'KeyW'); await D.advance(1.2); return [w.z - z, ...game.walkers.map((x) => x.z)]; })));
    check('Both walk at the same moment, and each sees the other where they are', v[0][0] > 1.5 && v[1][0] > 1.5 && Math.abs(v[0][1] - v[1][1]) < 0.3 && Math.abs(v[0][2] - v[1][2]) < 0.3, JSON.stringify(v)); await b.evaluate(() => { D.alone = false; });
    const finds = await ev(async () => { const r = [await go(0, 0, -7)]; if (r[0] === 'arrived') r[0] = 'ok'; for (const id of ['decree', 'statue', 'well', 'anvil', 'ledger']) r.push(await act(id)); return r; }); check('Kael finds and reads things, and both read them', all(finds), bad(finds)); await alike('after the first finds');
    const hers = await b.evaluate(async () => { D.busy = true; const r = []; for (const id of ['barn_sacks', 'farm_chest']) r.push(await act(id)); D.busy = false; return r; }); check('Umbra finds things too, for both', all(hers) && await ev(() => game.inventory.has('brigandine')), bad(hers)); await alike('after her finds');
    const people = await ev(async () => [await act('cellar', ['pry bar']), await meet('maren', ['still warm', 'about the dead', 'food ration', 'Look after']), await meet('brannoc', ['desert', 'healing potion', 'more of you', 'Whistle'])]); check('Conversations are shared', all(people), bad(people)); await shot(b, '03-square-umbra'); await alike('after the conversations');
    const at = await ev(async () => D.walk(0, 0, 22)); await ev(() => D.settled()); await pause(300); await shot(a, '04-corin-kael'); await shot(b, '04-corin-umbra');
    await ev(() => D.talk(['too late for you', 'Wren is alive'])); check('The first great meeting turns into a fight', await until(a, 'fight', () => game.state.mode === 'combat'), at); await ev(() => D.advance(2)); await shot(a, '05-fight-kael'); await shot(b, '05-fight-umbra');
    const f = await ev(() => settle('merciful')); check('He can be saved by two', await ev(() => game.state.has('corin_saved')), JSON.stringify(f)); await alike('after the fight');
    const altar = await ev(async () => { const r = [await act('journal'), await act('rune_crown')]; for (const s of ['sun', 'moon', 'blades']) r.push(await act(`rune_${s}`)); await D.advance(4); return { r, open: game.state.has('altar_open') }; }); check('The signs over the crypt need the hand of each, and then both', all(altar.r) && altar.open, bad(altar.r)); await alike('at the altar');
    await sanctuary();
  },
};
/** From the great door to the end of Chapter One. */
async function sanctuary() {
  const door = await ev(async () => [await act('great_door', ['Set Solara beneath the moon']), await act('altar')]); check('Down into the sanctuary', all(door) && await ev(() => game.state.has('read_prophecy')), bad(door)); await alike('in the hall');
  const alone = await ev(async () => { await go(23.5, -20, 71.5, 0.6); const m = game.world.mirrors[1]; await D.press('KeyE'); return game.world.mirrors[1] === m; });
  const light = await ev(async () => { for (const [i, n] of [[0, 1], [1, 3], [2, 3]]) for (let k = 0; k < n; k++) { if (game.state.has('light_solved')) break; const r = await D.use(`mirror_${i}`); if (r !== 'ok') return `mirror ${i}: ${r}`; if (i === 0) await D.advance(0.1); } return game.state.has('light_solved') ? 'ok' : `mirrors ${game.world.mirrors}`; });
  check('The Trial of Light needs both: one on the plate, the other at the mirror', alone && light === 'ok', `${alone} ${light}`); await shot(b, '06-light-umbra'); const f1 = await ev(async () => { for (let i = 0; i < 100 && game.state.mode !== 'combat'; i++) await D.advance(0.2); return settle('vigil'); }); check('The Echo is beaten', await ev(() => game.state.has('trial_light')), JSON.stringify(f1)); await alike('after the Trial of Light');
  const cross = () => b.evaluate(async () => {
    D.busy = true; await D.walk(20, -20, 17.2, 0.5); game.camera.yaw = Math.PI; D.key('keydown', 'KeyW'); D.key('keydown', 'ShiftLeft'); const p = game.walkers[1];
    for (let n = 0; n < 400; n++) { await D.advance(1 / 60); if (p.z < 16.4 && p.grounded && p.z > 15) D.key('keydown', 'Space'); if (!p.grounded && p.z < 13.8) D.tap('KeyQ'); if (p.z < 9 && p.grounded || p.y < -24) break; } for (const k of ['KeyW', 'ShiftLeft', 'Space']) D.key('keyup', k); await D.advance(0.3); D.held = true; D.busy = false; return p.z < 9.4 ? 'ok' : D.pos().join();
  });
  const dark = await ev(async () => { const w = await go(20, -20, 21, 0.8); return w; }); await ev(async () => { if (game.state.mode === 'dialogue') await D.talk(); }); const over = await cross(); await shot(b, '07-chasm-umbra');
  const plate = await ev(async () => { const w = await go(20, -20, 17.2, 0.4); await D.advance(0.4); return w; }), far = await b.evaluate(async () => { D.held = false; D.busy = true; const o = D.find('obelisk_2'); await D.walk(...o.at, 1.6); await D.press('KeyE'); await D.advance(0.3); D.busy = false; D.held = true; return game.world.broken[2]; });
  const near = await ev(async () => { for (const i of [0, 1]) { const o = D.find(`obelisk_${i}`); await D.walk(...o.at, 1.6); await D.press('KeyE'); } return game.state.has('shadow_solved'); }); await b.evaluate(() => { D.held = false; });
  check('The Trial of Shadow needs both: Umbra beyond the chasm, Kael in the light', over === 'ok' && far && near, JSON.stringify({ dark, over, plate, far, near })); const f2 = await ev(async () => { for (let i = 0; i < 100 && game.state.mode !== 'combat'; i++) await D.advance(0.2); return settle('wrath'); }); check('The Shade is beaten', await ev(() => game.state.has('trial_shadow')), JSON.stringify(f2)); await alike('after the Trial of Shadow');
  await ev(async () => { await D.walk(47, -20, 42); if (document.querySelector('.dialogue.on')) await D.talk(); await D.advance(1.5); }); await shot(a, '08-guardian-kael'); await shot(b, '08-guardian-umbra'); const f3 = await ev(() => settle('unity')); check('The Guardian falls', await ev(() => game.state.has('trial_unity')), JSON.stringify(f3)); await alike('after the Trial of Unity');
  await b.evaluate(() => { D.page = 'Keep exploring'; }); const end = await ev(async () => { const r = await act('portal'); for (let i = 0; i < 80 && !document.querySelector('.menu.on.ending'); i++) { if (document.querySelector('.dialogue.on button')) await D.talk(); await D.advance(0.2); } return `${r} ${document.querySelector('.menu.on.ending')?.innerText ?? 'no ending'}`; });
  check('Chapter One ends for both', /End of Chapter/.test(end), end.replace(/\n+/g, ' | ').slice(0, 300)); await shot(b, '09-ending-umbra'); await ev(() => click('Keep exploring')); await ev(() => D.advance(1)); await alike('at the end');
}

const wanted = process.argv.slice(2); let code = 0;
try { for (const name of wanted.length ? wanted : Object.keys(RUNS)) { console.log(`\n--- ${name}`); await RUNS[name](); } } catch (e) { check('the run went to its end', false, e.stack); for (const p of [a, b]) console.log(JSON.stringify(await state(p).catch(String))); }
check('No errors, and nothing had to be put right', !errors.length && !(await ev(() => game.mended.length)), errors.slice(0, 6).join('\n')); console.log(`\n${results.filter(Boolean).length} of ${results.length} checks passed`); if (results.includes(false)) code = 1;
await browser.close(); await halt(); rmSync(saves, { recursive: true, force: true }); process.exit(code);
