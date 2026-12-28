/**
 * Plays the Beacon Night of The Broken Oath from beginning to end in two real browsers, with the real server between them.
 * The second browser joins through this computer's network address, as the other Mac would.
 *
 *   npm run build:all && npm run test:coop
 *
 * On the way it refreshes a page, cuts a line, stops and restarts the host in the middle of a fight, sends requests twice,
 * and makes the two disagree. Options: SHOTS=folder saves screenshots.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { networkInterfaces, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = await import('playwright').catch(() => createRequire(join(process.execPath, '../../lib/node_modules/x.js'))('playwright'));
const root = fileURLToPath(new URL('../..', import.meta.url)), shots = process.env.SHOTS, saves = mkdtempSync(join(tmpdir(), 'broken-oath-')), PORT = 5188, file = join(saves, 'the-broken-oath.json');
if (shots) mkdirSync(shots, { recursive: true });
const lan = Object.values(networkInterfaces()).flat().find((a) => a.family === 'IPv4' && !a.internal)?.address ?? '127.0.0.1';
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const results = [], errors = [], check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  (${detail})`}`); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

let server; const serve = async () => { server = spawn(process.execPath, ['dist-server/main.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), TWIN_SOULS_SAVES: saves }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((r) => server.stdout.on('data', (d) => { if (String(d).includes('On this Mac')) r(); })); };
const halt = () => new Promise((r) => { server.once('exit', r); server.kill('SIGTERM'); });
process.on('exit', () => server.kill()); process.on('SIGTERM', () => process.exit(1));
await serve();

// If this computer sends its web traffic through a proxy, its own address on the network must not go that way.
const direct = [process.env.no_proxy ?? process.env.NO_PROXY, lan].filter(Boolean).join(',');
const browser = await chromium.launch({ args, env: { ...process.env, NO_PROXY: direct, no_proxy: direct } });
async function open(name, host, hash) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage();
  // Without a graphics card a picture takes most of a second, so only a few are drawn. The game itself runs at full speed.
  await page.addInitScript(() => { let g; Object.defineProperty(window, 'game', { get: () => g, set: (v) => { g = v; const draw = g.scene.render.bind(g.scene); let n = 0; g.scene.render = () => { if (n++ % 400 === 200) draw(); }; g.draw = draw; } }); });
  await page.addInitScript(() => { if (!localStorage.getItem('twin-souls.settings')) localStorage.setItem('twin-souls.settings', JSON.stringify({ quality: 'low', look: 2, volume: 0, difficulty: 'story' })); });
  page.on('pageerror', (e) => errors.push(`[${name}] ${e.stack?.slice(0, 600)}`)); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_CONNECTION|WebSocket connection|net::/.test(m.text())) errors.push(`[${name}] ${m.text().slice(0, 300)}`); });
  await page.goto(`http://${host}:${PORT}/coop.html?debug${hash}`); return page;
}
const until = async (page, what, fn, arg, timeout = 40000) => { try { await page.waitForFunction(fn, arg, { timeout, polling: 60 }); return true; } catch { check(`waited for: ${what}`, false, JSON.stringify(await page.evaluate(() => ({ status: game.line.status, seats: game.line.seats, mode: game.state.mode, phase: game.line.rec?.phase, wave: game.line.rec?.wave, menu: document.querySelector('.menu.on h1')?.textContent }))).slice(0, 400)); return false; } };
const rec = (p) => p.evaluate(() => game.line.rec), shot = async (p, name) => { if (shots) { await p.evaluate(() => { game.draw(); game.draw(); }); await p.screenshot({ path: join(shots, `${name}.png`) }); } };
const button = (p, text) => p.locator('.menu.on button', { hasText: text }).first().click();
/** Stands somewhere, as if the player had walked there, and waits until the server has heard of it. */
const stand = async (p, x, z) => { await p.evaluate(([x, z]) => { game.player.place(-3000 + x, 0, z); game.friend.forget(); }, [x, z]); await pause(250); };
const use = async (p, words) => { if (await until(p, `prompt "${words}"`, (w) => document.querySelector('.coop-hud .prompt.on')?.textContent.includes(w), words, 8000)) await p.keyboard.press('e'); };

const one = await open('one', 'localhost', '#host'), two = await open('two', lan, '#join');
// In this test the second browser is on the host's own computer after all, so the page asks whether it means to join from here.
await two.locator('button', { hasText: 'Host the game here' }).click({ timeout: 90000 });
for (const p of [one, two]) await until(p, 'lobby', () => document.querySelector('.menu.on h1')?.textContent === 'The Broken Oath' && document.querySelector('[data-side]'), null, 90000);
check('Both browsers are in one session, the second through the network address', (await one.evaluate(() => game.slot)) === 0 && (await two.evaluate(() => game.slot)) === 1, lan);
check('The host sees the address for the other Mac', (await one.evaluate(() => game.line.welcome.addresses[0])).includes(lan));
await until(one, 'friend seen', () => game.line.friend.here); await shot(one, '01-lobby');
const third = await open('three', 'localhost', '#join'); check('A third browser is told that both places are taken', await until(third, 'full', () => document.querySelector('.menu.on h1')?.textContent === 'Two are playing already', null, 60000)); await third.context().close();
await two.locator('[data-side=flame]').click(); await until(one, 'exchange', () => game.rec.sides[0] === 'shade'); check('Choosing the other hero exchanges the two', (await rec(two)).sides[1] === 'flame');
await one.locator('[data-side=flame]').click(); await until(two, 'exchange back', () => game.rec.sides[0] === 'flame');
await two.locator('select').first().selectOption('3'); await until(one, 'cloak', () => game.rec.cloaks.shade === 3); check('A cloak colour is seen by both', true);
await button(one, 'Begin'); await until(one, 'waiting', () => document.querySelector('.menu.on h1')?.textContent === 'Nearly there'); await button(two, 'Begin');
for (const p of [one, two]) await until(p, 'conversation', () => game.state.mode === 'dialogue' && document.querySelector('.coop-talk.on'));
await pause(1200); await shot(one, '02-conversation');

// --- Conversation and decisions
const say = async (p, i) => { const b = p.locator('.coop-talk .choices button').nth(i); await b.waitFor(); await pause(220); await b.click(); };
const at = (p, node) => until(p, `line ${node}`, (n) => game.rec.talk?.at === n, node);
await say(one, 0); await pause(400); check('One player cannot hurry the other past a line', (await rec(two)).talk.at === 'hello'); await say(two, 0);
await at(one, 'thief'); await say(one, 0); await say(two, 0); await at(one, 'caught');
for (let i = 0; i < 2; i++) { await say(one, 0); await say(two, 1); await until(one, 'disagreement', (n) => game.rec.talk.differed === n, i + 1); }
await pause(300); await shot(two, '03-disagreement'); check('A disagreement decides nothing', !(await rec(one)).decided.timber);
await say(one, 0); await say(two, 1); await until(one, 'coin', () => !!game.rec.decided.timber); check('The third time a coin decides, and the loser has the last word next', (await rec(one)).word !== null, JSON.stringify([(await rec(one)).decided, (await rec(one)).word]));
for (let i = 0; i < 9; i++) { const r = await rec(one); if (!r.talk) break; const c = r.talk.at === 'wounded'; if (c) { await say(one, 1); await say(two, 0); await until(one, 'differed', () => game.rec.talk.differed === 1); await say(one, 0); await say(two, 0); } else { await say(one, 0); await say(two, 0); } await until(one, 'next line', (was) => game.rec.talk?.at !== was, r.talk.at); }
check('Both agree, after one has changed their vote', (await rec(one)).decided.wounded === 'stay'); for (const p of [one, two]) await until(p, 'the hill', () => game.state.mode === 'explore');

// --- Moving
const z0 = await one.evaluate(() => game.player.z); await Promise.all([one, two].map((p) => p.keyboard.down('w'))); await pause(1600); await Promise.all([one, two].map((p) => p.keyboard.up('w'))); await pause(700);
const seen = await one.evaluate(() => [game.player.x, game.player.z, game.friend.actor.x, game.friend.actor.z]), other = await two.evaluate(() => [game.player.x, game.player.z, game.friend.actor.x, game.friend.actor.z]);
check('Both walk at the same moment, each with a camera of their own', seen[1] > z0 + 1 && other[1] > z0 + 1, seen.map((v) => v.toFixed(1)).join(' ')); const off = Math.hypot(seen[2] - other[0], seen[3] - other[1]); check('Each sees the other where they stand', off < 0.1, `${off.toFixed(3)} m apart`);
await shot(one, '04-hill');

// --- The bridge, gathering, building
await stand(one, -4.6, -35); await stand(two, 4.6, -35); await use(one, 'Wake the rune'); await until(two, 'call', () => game.rec.hands?.what === 'bridge'); check('One rune alone does nothing', !(await rec(two)).gathered.includes('bridge')); await use(two, 'Wake the rune'); await until(one, 'bridge', () => game.rec.gathered.includes('bridge')); check('Two runes together raise the bridge', true);
await stand(one, -8, -39.6); const before = (await rec(one)).bag.timber; await until(one, 'heap', () => document.querySelector('.prompt.on')?.textContent.includes('Take the timber'), null, 8000);
await stand(two, -8, -42.4); await Promise.all([one, two].map((p) => p.keyboard.press('e'))); await until(one, 'gathered', () => game.rec.gathered.includes('t_road')); await pause(400); const got = (await rec(two)).bag.timber - before; check('Both take the same heap at the same moment, and it counts once', got > 0 && got === (await one.evaluate(() => game.rec.bag.timber)) - before && got < 20, `${got} timber`);
const twice = await one.evaluate(async () => { const was = game.rec.bag.timber, m = { t: 'ask', id: Date.now() + 5000, r: { t: 'place', piece: ['bridge', -3001, -29, 0, 0, 0] } }; game.player.place(-3001, 0, -34); await new Promise((r) => setTimeout(r, 300)); game.line.say(m); game.line.say(m); await new Promise((r) => setTimeout(r, 700)); game.line.asked = m.id; return [was - game.rec.bag.timber, game.rec.built.filter((p) => p[0] === 'bridge' && p[2] === -29).length]; });
check('A request that arrives twice is carried out once', twice[1] === 1, JSON.stringify(twice));
await until(two, 'bridge built', () => game.build.plan.pieces.some((p) => p.kind === 'bridge' && p.z === -29)); check('What one builds stands in the world of the other', true); await shot(two, '05-bridge');
const far = await two.evaluate(async () => { game.line.ask({ t: 'turn', stone: 0 }); await new Promise((r) => setTimeout(r, 400)); return game.rec.signs; }); check('The server refuses what is out of reach', JSON.stringify(far) === JSON.stringify((await rec(one)).signs));

// --- Refresh
const kept = await rec(one);
await two.evaluate(() => { const go = game.hud.update; let n = 0; game.hud.update = function () { if (n++ < 3) throw new Error('on purpose'); return go.apply(this); }; }); await pause(1500);
check('Three bad pictures do not stop the page', await two.evaluate(async () => { const t = game.clock.now; await new Promise((r) => setTimeout(r, 1500)); return game.clock.now > t && !document.querySelector('.loading.fault'); }));
await two.evaluate(() => { game.hud.update = () => { throw new Error('on purpose'); }; }); check('A page that cannot go on says so, and offers the way back in', await until(two, 'the offer', () => document.querySelector('.loading.fault button')));
for (let i = errors.length; i--;) if (/on purpose/.test(errors[i])) errors.splice(i, 1);
await Promise.all([two.waitForEvent('load'), two.locator('.loading.fault button').click()]); check('A refreshed page returns to the same hero by itself', await until(two, 'back after refresh', () => window.game?.line?.playing && game.slot === 1 && game.state.mode === 'explore', null, 90000)); check('Nothing is lost by it', JSON.stringify((await rec(two)).built) === JSON.stringify(kept.built)); for (const p of [one]) await until(p, 'going on', () => game.line.playing);
// --- The mouse. Playwright's own questions count as something the player did, and then the browser never refuses the mouse. So these do not.
const quiet = await two.context().newCDPSession(two), look = async () => JSON.parse((await quiet.send('Runtime.evaluate', { returnByValue: true, userGesture: false, expression: `JSON.stringify({ on: !!window.game?.line?.playing && game.state.mode === 'explore', yaw: window.game?.camera.yaw, held: !!document.pointerLockElement, note: !!document.querySelector('.look-hint.on') })` })).result.value);
const sweep = async () => { const { yaw } = await look(); await two.mouse.move(400, 300); for (let i = 1; i <= 10; i++) await two.mouse.move(400 + i * 15, 300); await pause(400); return (await look()).yaw - yaw; };
const comeBack = async () => { await two.reload(); for (let i = 0; i < 300 && !(await look().catch(() => ({}))).on; i++) await pause(200); await pause(500); };
await comeBack(); const refused = await look(), free = await sweep(); check('Without the mouse the game says so, and the view turns all the same', !refused.held && refused.note && Math.abs(free) > 0.1, JSON.stringify({ ...refused, free }));
await two.mouse.click(640, 300); await pause(500); const clicked = await look(), held = await sweep(); check('A click on the game captures the mouse', clicked.held && !clicked.note && Math.abs(held) > 0.1, JSON.stringify({ ...clicked, turned: held }));
await comeBack(); const before2 = await look(); await two.keyboard.press('w'); await pause(500); const pressed = await look(); check('So does the first key', !before2.held && pressed.held && !pressed.note); await until(one, 'going on', () => game.line.playing);
// --- Pause
await one.keyboard.press('Escape'); check('A pause stops both, and names who paused', await until(two, 'paused', () => /has paused/.test(document.querySelector('.menu.on h1')?.textContent ?? ''))); await shot(two, '06-paused'); await button(one, 'Resume'); await until(two, 'resumed', () => game.line.playing);

// --- The stones
const need = await one.evaluate(async () => game.hill && game.rec.seed); const stones = [[-9.5, -7, one], [9.5, -7, one], [-10, 7, two], [10, 7, two]];
await stand(two, -9.5, -9); check('Only the other player sees which sign a stone needs', await two.evaluate(() => /answers only/.test(document.querySelector('.prompt').textContent)), `seed ${need}`); await stand(one, -11, -8.4); await two.evaluate(() => { game.camera.yaw = 0; game.camera.snap(); }); await pause(400); await shot(two, '07-stones');
for (let i = 0; i < 4; i++) { const [x, z, p] = stones[i]; await stand(p, x, z - 1.6); for (let k = 0; k < 4 && (await rec(p)).phase === 'dusk'; k++) { const wanted = await p.evaluate(async (i) => { const s = game.hill.stones[i]; return window.needed?.(game.rec.seed)[i] ?? null; }, i); const now = (await rec(p)).signs[i]; if (wanted !== null ? wanted === now : false) break; await use(p, 'Turn the stone'); await pause(350); } }
await until(one, 'stones solved', () => game.rec.phase === 'open'); await pause(2600);
await stand(one, -2.6, -1.5); await stand(two, 2.6, -1.5); await use(one, 'Light the beacon'); await until(two, 'hands', () => game.rec.hands); await use(two, 'Light the beacon'); check('Both light the beacon', await until(one, 'lit', () => game.rec.phase === 'prepare')); await pause(1500); await two.evaluate(() => { game.player.place(-2998, 0, -10); game.camera.yaw = -0.3; game.camera.snap(); }); await pause(700); await shot(two, '08-beacon');

// --- The fights
/** Plays a round for both: the dead with a heavy blow are struck together, and somebody always feeds a low fire. */
const fightOn = async (act = {}) => {
  let rounds = 0, tried = {}; const t0 = Date.now();
  while (Date.now() - t0 < 420000) {
    const s = await one.evaluate(() => ({ mode: game.state.mode, phase: game.rec.phase, choosing: !!game.duoUI.keys.length, view: game.fight?.view, playing: game.line.playing }));
    if (s.mode !== 'combat' && s.phase !== 'fight') return rounds; if (!s.choosing) { await pause(120); continue; }
    if (!(await two.evaluate(() => !!game.duoUI.keys.length || game.duoUI.healthOf(1) <= 0))) { await pause(80); continue; }
    if (act[rounds] && !tried[rounds]) { tried[rounds] = 1; await act[rounds](); continue; }
    rounds++; await Promise.all([one, two].map((p, me) => p.evaluate((me) => {
      const v = game.fight?.view, ids = [...document.querySelectorAll('.duo .act')], can = (id) => ids.find((b) => b.dataset.action === id && !b.classList.contains('blocked')), alive = v.foes.map((f, i) => ({ f, i })).filter((x) => x.f.health > 0); if (v.health[me] <= 0) return;
      const heavy = alive.find((x) => x.f.intent.heavy) ?? alive.sort((a, b) => a.f.health - b.f.health)[0]; game.duoUI.select(heavy.i);
      const pick = v.health[1 - me] <= 0 && can('raise') || v.fuel < 35 && can('feed') || can('twin') && v.energy.every((e) => e >= 40) && v.fuel > 40 && can('twin') || me === 0 && Math.min(...v.health) < 45 && can('mend') || me === 1 && can('shade') || can('strike'); pick.click();
    }, me))); await pause(300);
  } check('a fight that ends', false); return rounds;
};
/** Presses at the right moment, as a good player would, by watching the ring. */
for (const p of [one, two]) await p.evaluate(() => { const show = game.duoUI.ring.show.bind(game.duoUI.ring); game.duoUI.ring.show = (x, y, left, ...rest) => { show(x, y, left, ...rest); if (left < 0.04 && game.duoUI.onPress) for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: 'Space', key: ' ' })); }; });
const horn = async () => { await stand(one, -4.4, -5); await stand(two, -3, -4.4); await use(one, 'Sound the horn'); await until(two, 'horn', () => game.rec.hands); await use(two, 'Sound the horn'); for (const p of [one, two]) await until(p, 'fight', () => game.duoUI.on && game.duoUI.keys.length > 0, null, 60000); };
await horn(); await shot(one, '09-fight');
const r1 = await fightOn({
  1: async () => { await two.context().setOffline(true); await two.evaluate(() => game.line.room?.connection?.close?.()); check('The other player waits while a line is down', await until(one, 'friend away', () => /Waiting for/.test(document.querySelector('.menu.on h1')?.textContent ?? ''), null, 20000)); await shot(one, '10-away'); await two.context().setOffline(false); check('A lost line comes back in the middle of a fight', await until(two, 'fight again', () => game.line.playing && game.duoUI.on && game.duoUI.keys.length > 0, null, 40000)); },
  2: async () => { await two.reload(); check('A refresh in the middle of a fight returns to that fight', await until(two, 'fight after refresh', () => window.game?.duoUI?.on && game.duoUI.keys.length > 0, null, 90000)); await two.evaluate(() => { const show = game.duoUI.ring.show.bind(game.duoUI.ring); game.duoUI.ring.show = (x, y, left, ...rest) => { show(x, y, left, ...rest); if (left < 0.04 && game.duoUI.onPress) for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: 'Space', key: ' ' })); }; }); },
});
check('The first wave is beaten', (await rec(one)).wave === 1, `${r1} rounds`); check('Both have the same record after it', JSON.stringify(await rec(one)) === JSON.stringify(await rec(two)) || (await pause(1200), (await rec(one)).wave === (await rec(two)).wave));

// --- The host stops
await horn(); await halt(); check('Both are told that the host has gone', await until(one, 'lost', () => document.querySelector('.menu.on h1')?.textContent === 'Connection lost') && await until(two, 'lost', () => document.querySelector('.menu.on h1')?.textContent === 'Connection lost')); await shot(two, '11-host-gone');
await serve(); check('When the host is back, the game goes on by itself, before the same wave', await until(one, 'back', () => game.line.playing && game.state.mode === 'explore' && game.rec.phase === 'prepare' && game.rec.wave === 1) && await until(two, 'back', () => game.line.playing && game.state.mode === 'explore' && game.rec.wave === 1));
check('Each still has the same hero', (await one.evaluate(() => game.rec.sides[game.slot])) === 'flame' && (await two.evaluate(() => game.rec.sides[game.slot])) === 'shade');
check('The browsers have copies of the campaign', await two.evaluate(() => JSON.parse(localStorage.getItem('twin-souls.coop.copy')).rec.wave === 1)); check('The one-player saves are not touched', await one.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith('twin-souls.save'))));
// A damaged file: the copy from the milestone before it is used.
await halt(); writeFileSync(file, '{"at":1,"rec":{"ver'); await serve(); check('A damaged save falls back to the one before it', await until(one, 'back again', () => game.line.playing && game.rec.wave >= 0 && game.rec.phase !== 'dusk', null, 40000), `wave ${(await rec(one)).wave}`);

for (let k = 0; k < 9 && (await rec(one)).phase !== 'dawn'; k++) {
  // Stone in the gaps, as far as the bag goes, and a few logs for the fire.
  for (const [x, z] of [[-18, -20], [-6, -17], [20, -10], [-21, 1], [19, 3], [6, -21], [-20, -8], [21, -18], [-16, 9], [14, 9], [-9, 22], [10, 21], [-20, 25], [-12, 18], [4, 19], [20, 18], [-3, 24], [-18, 19], [0, 21], [15, 24], [7, 17]]) { await one.evaluate(async ([x, z]) => { game.player.place(-3000 + x, 0, z + 1.2); const h = [...game.hill.heaps].find(([, m]) => Math.abs(m.position.x + 3000 - x) < 0.1 && Math.abs(m.position.z - z) < 0.1); if (h?.[1].isEnabled()) { await new Promise((r) => setTimeout(r, 130)); game.ask({ t: 'gather', id: h[0] }); } }, [x, z]); }
  await pause(400); for (const g of [-15, 1, 17]) for (const d of [-2, 0, 2]) await two.evaluate(async ([g, d]) => { game.player.place(-3000 + g, 0, 11); await new Promise((r) => setTimeout(r, 130)); if (game.rec.bag.timber > 14 || game.rec.bag.stone >= 6) game.ask({ t: 'place', piece: [game.rec.bag.stone >= 6 ? 'stone_wall' : 'wall', -3000 + g + d, 14, 0, 0, 0] }); }, [g, d]);
  if (!k) { // Once with the keys, as a player would.
    await stand(two, 8, -19); await two.evaluate(() => { game.camera.yaw = 0; game.camera.pitch = 0.3; game.camera.snap(); }); const was = (await rec(two)).built.length; await two.keyboard.press('b'); await pause(500); await shot(two, '12-building'); await two.keyboard.press('e'); check('A player builds with the keys', await until(one, 'floor', (n) => game.rec.built.length === n + 1 && game.rec.built.at(-1)[0] === 'floor', was, 8000)); await two.keyboard.press('b');
  }
  await pause(500); if (!k) { await two.evaluate(() => { game.player.place(-2998, 0, 6); game.camera.yaw = 0; game.camera.snap(); }); await pause(500); await shot(two, '12-walls'); }
  await stand(two, 2.6, -1.5); for (let i = 0; i < 3; i++) { await two.evaluate(() => game.ask({ t: 'feed' })); await pause(120); }
  const { wave } = await rec(one); await horn(); if (wave === 2) await shot(one, '13-captain'); const n = await fightOn(); const now = await rec(one); console.log(`      wave ${wave + 1}: ${now.wave > wave ? 'beaten' : 'lost'} in ${n} rounds, gaps ${now.built.length} pieces, fire ${now.fuel}`);
}
check('The night is won', (await rec(two)).phase === 'dawn'); check('The end is shown to both', await until(one, 'dawn', () => document.querySelector('.menu.on h1')?.textContent === 'Dawn', null, 60000) && await until(two, 'dawn', () => document.querySelector('.menu.on h1')?.textContent === 'Dawn', null, 60000)); await shot(one, '14-dawn');
await button(one, 'Play the night again'); await until(two, 'asked', () => game.rec.hands?.what === 'again'); check('One alone cannot start it again', (await rec(one)).phase === 'dawn'); await button(two, 'Yes, play it again'); check('Both together can', await until(one, 'new evening', () => game.rec.phase === 'dusk' && game.state.mode === 'dialogue'));
await halt(); check('The save folder holds the campaign and its copies', readdirSync(saves).length >= 2, readdirSync(saves).join(', ')); check('The save is whole', !!JSON.parse(readFileSync(file, 'utf8')).rec);
await browser.close(); rmSync(saves, { recursive: true, force: true });
if (errors.length) console.log(`\nErrors in the browsers:\n${[...new Set(errors)].slice(0, 12).join('\n')}`); check('No errors in either browser', !errors.length, errors.length);
console.log(`\n${results.filter(Boolean).length} of ${results.length} passed`); process.exit(results.every(Boolean) ? 0 : 1);
