/**
 * A machine that plays without knowing the game: it presses what it likes, in any order, and looks for the things that must
 * never happen. Those are an error, a scene that never ends, a fight that waits for nobody, and a Kael who cannot be moved.
 *
 *   npm run build && node tests/e2e/monkey.mjs <chapters> <seconds for each> <seed>      for example  2,5 60 1
 *
 * The same seed plays the same way, as nearly as a browser allows. DIST=folder plays another build, such as an older one.
 */
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = await import('playwright').catch(() => createRequire(join(process.execPath, '../../lib/node_modules/x.js'))('playwright'));
const dist = process.env.DIST ?? fileURLToPath(new URL('../../dist', import.meta.url)), [list = '1,2,3,4,5,6,7,8,9,10', seconds = '60', first = '1'] = process.argv.slice(2);
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { let f = join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html'; if (!existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), faults = new Map();
const fault = (text) => { const n = faults.get(text) ?? 0; faults.set(text, n + 1); if (!n) console.log('FAULT', text); };
page.on('pageerror', (e) => fault((e.stack ?? String(e)).slice(0, 900))); page.on('console', (m) => { if (m.type() === 'error') fault(m.text().slice(0, 900)); }); page.on('crash', () => fault('The page crashed'));
await page.goto(`http://localhost:${server.address().port}/?debug`); await page.waitForFunction(() => window.game?.engine, null, { timeout: 120000 });

/** Runs inside the page: one game, for so many seconds. */
async function play({ chapter, seconds, seed }) {
  const g = game, real = (ms) => new Promise((r) => setTimeout(r, ms)), key = (type, code, more = {}) => window.dispatchEvent(new KeyboardEvent(type, { code, key: /^Digit/.test(code) ? code[5] : code, bubbles: true, ...more })), tap = (c) => { key('keydown', c); key('keyup', c); };
  let s = seed * 7919 + chapter * 104729; const rnd = () => { s = s * 16807 % 2147483647; return s / 2147483647; }, pick = (l) => l[Math.floor(rnd() * l.length)];
  g.engine.stopRenderLoop(); const did = [], note = (t) => { did.push(t); if (did.length > 14) did.shift(); }, bad = [], tell = (t) => { bad.push(`${t}. Before that: ${did.join('; ')}`); };
  const begin = () => { if (chapter === 1) g.startNew(); else if (g.startChapter) g.startChapter(chapter, false); else g.startChapterTwo(false); Object.assign(g.state.data.stats.attributes, { might: 25, vigour: 25 }); g.stats.restore(); for (const m of ['timber', 'stone', 'cloth', 'iron']) try { g.inventory.add(m, 60); } catch { /* not in this build */ } };
  g.settings.difficulty = pick(['story', 'normal']); g.settings.timingHelp = 'auto'; begin();
  const step = async (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) { g.update(dt); for (let k = 0; k < 6; k++) await null; } };
  const shown = (q) => [...document.querySelectorAll(q)], free = () => g.state.mode === 'explore' && g.player.grounded;
  /** Can Kael be moved? Every key is let go first, as a player would. */
  const moves = async () => {
    const p = g.player, from = [p.x, p.y, p.z], yaw = p.yaw; for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) key('keyup', c); let most = 0;
    for (let a = 0; a < 8 && most < 0.3 && g.state.mode === 'explore'; a++) { g.camera.yaw = a * Math.PI / 4; key('keydown', 'KeyW'); await step(9); key('keyup', 'KeyW'); most = Math.max(most, Math.hypot(p.x - from[0], p.z - from[2])); }
    if (g.state.mode !== 'explore') return true; if (most >= 0.3) p.place(...from, yaw); return most >= 0.3;
  };
  const end = performance.now() + seconds * 1000; let last = '', still = 0, scenes = 0, fights = 0, wasFree = true, lastMode = '', begun = 0;
  while (performance.now() < end) {
    const m = g.state.mode, p = g.player; await real(0);
    if (![p.x, p.y, p.z, p.yaw, g.camera.camera.position.x].every(Number.isFinite)) { tell(`Kael's place is not a number (${[p.x, p.y, p.z, p.yaw]})`); begin(); continue; }
    if (g.chapter !== chapter) { note(`arrived in ${g.chapter}`); begin(); begun++; continue; }
    if (m === 'explore' && lastMode !== 'explore') { scenes++; await step(3); if (free() && wasFree && !await moves()) { tell(`Kael cannot move at ${[p.x, p.y, p.z].map((v) => v.toFixed(2))} in Chapter ${chapter}`); begin(); } }
    lastMode = g.state.mode;
    const talk = shown('.dialogue.on .choices button, .paper-wrap.on button'), menu = shown('.menu.on button').filter((b) => !b.disabled && !/main menu|step away/i.test(b.innerText)), acts = shown('.combat.on .actions:not(.waiting) button');
    if (shown('.menu.on h1').some((h) => h.innerText === 'Something went wrong')) { tell('The game went back to the last save'); begin(); continue; }
    if (menu.length) { const b = menu.find((x) => /Resume|Fight again|Carry on/.test(x.innerText)) ?? pick(menu); note(`page: ${b.innerText.slice(0, 30)}`); b.click(); await step(2); }
    else if (m === 'paused') tap('Escape');
    else if (talk.length) { await real(122); const now = shown('.dialogue.on .choices button, .paper-wrap.on button'); if (now.length) { const b = pick(now); if (now.length > 1) note(`said: ${b.innerText.replace(/\s+/g, ' ').slice(0, 40)}`); if (rnd() < 0.25) tap('KeyX'); else b.click(); } await step(2); }
    else if (acts.length) { if (rnd() < 0.3) tap('Tab'); const k = rnd() < 0.7 ? 0 : Math.floor(rnd() * acts.length); acts[k].click(); fights++; await step(8); }
    else if (m === 'panel') { if (rnd() < 0.4) { const b = shown('.panel.on button'); if (b.length) pick(b).click(); } tap('Escape'); await step(2); }
    else if (m !== 'explore') await step(8, pick([1 / 120, 1 / 60, 1 / 30, 1 / 20]));
    else {
      const what = rnd(), offers = g.story.offers?.() ?? g.story.interactions.map((i) => ({ x: i.at[0], y: i.at[1], z: i.at[2], radius: i.radius ?? 2, prompt: i.prompt })), stand = (x, y, z, r) => {
        for (let n = 0; n < 12; n++) { const a = rnd() * 6.28, q = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }, h = g.world.collision.groundAt(q.x, q.z, y + 0.4); if (Math.abs(h - y) < 0.9 && !g.world.collision.push(q.x, q.z, h, 0.36).hit) { p.place(q.x, h, q.z, a); return true; } } return false; };
      if (what < 0.45 && offers.length) { const o = pick(offers); if (stand(o.x, o.y, o.z, Math.min(1.3, o.radius * 0.6))) { await step(2); const words = document.querySelector('.prompt.on')?.innerText?.replace(/\s+/g, ' ') ?? ''; if (words) note(`used: ${words.slice(0, 40)}`); wasFree = free() && await moves(); tap('KeyE'); await step(2); } }
      else if (what < 0.6) { const t = pick(g.story.triggers ?? []); if (t && stand(t.at[0], t.at[1], t.at[2], t.radius * 0.6)) { note(`walked into ${t.id}`); await step(3); } }
      else if (what < 0.66) { const q = pick(g.story.patrols); if (q && stand(q.actors[0].x, q.actors[0].y, q.actors[0].z, 3)) { note(`met ${q.def.id}`); await step(10); } }
      else if (what < 0.8) { const keys = [pick(['KeyW', 'KeyA', 'KeyS', 'KeyD']), pick(['KeyW', 'ShiftLeft', 'Space', 'KeyQ', 'KeyC'])]; keys.forEach((k) => key('keydown', k)); await step(20 + Math.floor(rnd() * 40)); if (rnd() < 0.15) { note('let go of a key while Command was down'); key('keydown', 'MetaLeft', { key: 'Meta', metaKey: true }); await step(2); key('keyup', 'MetaLeft', { key: 'Meta' }); } else keys.forEach((k) => key('keyup', k)); }
      else if (what < 0.92 && g.canBuild) { // Builds all round himself, and takes some of it down again.
        note('built'); if (!g.build.active) tap('KeyB'); await step(1); for (let i = 0; i < 6 && g.build.active; i++) { if (rnd() < 0.3) tap('KeyG'); tap(`Digit${Math.floor(rnd() * 8)}`); if (rnd() < 0.4) tap('KeyT'); g.camera.yaw = rnd() * 6.28; g.camera.pitch = 0.1 + rnd() * 0.4; await step(2); tap('KeyE'); await step(1); } if (g.build.active) tap('KeyB'); await step(2);
      } else if (what < 0.95) { tap(pick(['KeyI', 'KeyM'])); await step(2); }
      else if (what < 0.97) { tap('Escape'); await step(1); }
      else if (what < 0.985) { note('saved and loaded'); g.save(); g.continueGame(); await step(2); }
      else { tap('KeyF'); await step(10); }
      if (g.state.mode === 'explore') { for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) if (g.input.isHeld({ KeyW: 'forward', KeyS: 'back', KeyA: 'left', KeyD: 'right' }[c])) { tell(`${c} is still held although nobody holds it`); key('keyup', c); } wasFree = rnd() < 0.7 ? wasFree : free() && await moves(); }
    }
    const sign = `${g.state.mode}|${document.querySelector('.dialogue.on')?.innerText ?? ''}|${g.stage.current ? g.stage.current.enemies.map((e) => e.health) : ''}${acts.length}${g.cinema?.playing}`;
    if (g.state.mode !== 'explore' && sign === last) { if (++still > 260) { tell(`Nothing happens any more: ${sign.slice(0, 200)}`); still = 0; begin(); } } else { still = 0; last = sign; }
  }
  return { bad, scenes, fights, begun };
}

let failed = 0;
for (const chapter of list.split(',').map(Number)) {
  const r = await Promise.race([page.evaluate(play, { chapter, seconds: Number(seconds), seed: Number(first) }), new Promise((r) => setTimeout(() => r(null), Number(seconds) * 1000 + 240000 /* a busy computer takes long to build a place */))]);
  if (!r) { console.log(`Chapter ${chapter}: the page does not answer any more`); failed++; break; }
  console.log(`Chapter ${chapter}: ${r.scenes} scenes, ${r.fights} turns of fighting, ${r.begun} times to its end, ${r.bad.length} things that must not happen`); r.bad.forEach((b) => console.log('  BAD', b)); failed += r.bad.length;
}
console.log(failed || faults.size ? `${failed} bad, ${faults.size} kinds of error` : 'Nothing went wrong'); await browser.close(); server.close(); process.exit(failed || faults.size ? 1 : 0);
