/**
 * Breaks the game on purpose, in a real browser, and checks that the player loses nothing by it.
 *
 *   npm run build && npm run test:trouble            URL=http://... tests a server that is already running.
 */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';

const { chromium } = await import('playwright').catch(() => createRequire(join(process.execPath, '../../lib/node_modules/x.js'))('playwright'));
const root = fileURLToPath(new URL('../..', import.meta.url)), server = process.env.URL ? null : await preview({ root, preview: { port: 4179 }, logLevel: 'error' }), url = process.env.URL ?? server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), ev = (f, a) => page.evaluate(f, a); let failed = 0;
page.on('pageerror', (e) => { if (!/on purpose/.test(String(e))) { failed++; console.log('ERROR', e.stack?.slice(0, 500)); } });
/** The checks follow each other so quickly that the game would think it was going round in circles. */
const fresh = () => ev(() => { game.trouble.back.length = 0; });
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  (${typeof detail === 'string' ? detail : JSON.stringify(detail)})`}`); };
await page.addInitScript(() => { if (!localStorage.getItem('twin-souls.settings')) localStorage.setItem('twin-souls.settings', JSON.stringify({ quality: 'low', look: 3, volume: 0, music: false })); });
await page.goto(`${url}?debug`); await page.waitForFunction(() => window.game?.engine, null, { timeout: 90000 });
await page.addScriptTag({ path: join(root, 'tests/e2e/driver.js') });
await ev(() => {
  const g = game; window.frame = async (n = 1) => { for (let i = 0; i < n; i++) { g.frame(1 / 30, 1 / 30); for (let k = 0; k < 6; k++) await null; } };
  window.title = () => document.querySelector('.menu.on h1')?.innerText ?? ''; window.push = (text) => { const b = [...document.querySelectorAll('.menu.on button')].find((x) => x.innerText.includes(text)); b?.click(); return !!b; };
  window.walks = async () => { const p = g.player, x = p.x, z = p.z; D.key('keydown', 'KeyW'); await D.advance(0.7); D.key('keyup', 'KeyW'); await D.advance(0.3); return Math.hypot(p.x - x, p.z - z) > 0.8; };
  /** Draws nothing: the pictures themselves are not what is tested here, and they are slow. */
  window.draw = g.scene.render.bind(g.scene); g.scene.render = () => {};
});

// --- Going round, first of all, while no place has been visited yet ---
const twice = await ev(async () => {
  // Everything that belongs to a chapter's place is there again the second time, although the place was taken down in between. One light, over the march of the dead, is kept for good.
  const seen = async (n) => {
    game.startChapter(n, false); game.director.clear(); await frame(3); const out = { lights: game.world.atmosphere.sources.length };
    for (const land of ['mountain', 'city', 'older', 'camp', 'archive', 'moor', 'quiet', 'fallen', 'last']) for (const m of game.world[land]?.root.getChildMeshes() ?? []) { const name = `${land} ${m.name.replace(/[\d:]+/g, '#')}`; out[name] = (out[name] ?? 0) + 1; }
    return out;
  };
  const first = {}, differs = {}; for (let n = 1; n <= 10; n++) first[n] = await seen(n);
  for (let n = 1; n <= 10; n++) { const again = await seen(n), bad = [...new Set([...Object.keys(first[n]), ...Object.keys(again)])].filter((k) => Math.abs((first[n][k] ?? 0) - (again[k] ?? 0)) > (k === 'lights' ? 1 : 0)).map((k) => `${k} ${first[n][k] ?? 0} > ${again[k] ?? 0}`); if (bad.length) differs[n] = bad.slice(0, 12); }
  return differs;
});
check('Everything in all ten chapters is there again on a second visit', !Object.keys(twice).length, twice);

// --- The loop ---
const loop = await ev(async () => {
  game.startChapter(2, false); let n = 0; const old = game.camera.update.bind(game.camera); game.camera.update = (...a) => { if (++n === 3) throw new Error('broken on purpose, once'); old(...a); };
  game.start(); await D.real(1500); game.engine.stopRenderLoop(); game.camera.update = old; return { n, mode: game.state.mode, notes: game.notes.all.filter((x) => x.text.includes('once')).length };
});
check('One failed picture does not stop the game, and is written down', loop.n > 5 && loop.mode === 'explore' && loop.notes === 1, loop);
const back = await ev(async () => {
  await walks(); game.state.data.gold = 77; game.save(); const x = game.player.x, old = game.camera.update; game.player.x += 9; game.camera.update = () => { throw new Error('broken on purpose, always'); };
  for (let i = 0; i < 25; i++) { await frame(); if (title()) break; } game.camera.update = old; const said = title(); push('Carry on'); return { said, gold: game.state.data.gold, there: Math.abs(game.player.x - x) < 0.1, walks: await walks() };
});
check('A picture that keeps failing goes back to the last save, and Kael can walk', back.said === 'Something went wrong' && back.gold === 77 && back.there && back.walks, back);

// --- Scenes ---
await fresh(); const scene = await ev(async () => { game.save(); void game.playScene(async () => { await game.clock.wait(0.2); throw new Error('scene broken on purpose'); }); await D.advance(1); const said = title(); push('Carry on'); return { said, mode: game.state.mode, walks: await walks() }; });
check('A scene that fails goes back to the last save, and Kael can walk', scene.said === 'Something went wrong' && scene.walks, scene);
await fresh(); const fight = await ev(async () => {
  game.startChapter(2, false); game.state.data.gold = 55; game.save(); game.state.set('m_choice', 'accept'); game.story.run('finale'); for (let i = 0; i < 600 && !(game.state.mode === 'combat' && game.stage.current && document.querySelector('.combat .actions:not(.waiting) button')); i++) { document.querySelector('.dialogue.on .choices button, .paper-wrap.on button')?.click(); if (i % 5 === 0) await D.real(125); await D.advance(0.2); }
  const foes = game.stage.current?.enemies.map((e) => e.def.name); game.stage.current.turn = () => { throw new Error('fight broken on purpose'); };
  document.querySelector('.combat .actions button:not(.blocked)').click(); await D.real(0); for (let i = 0; i < 40 && !title(); i++) await D.advance(0.5); const said = title(); push('Carry on'); return { foes, said, gold: game.state.data.gold, bars: !!document.querySelector('.combat.on'), state: [game.state.mode, document.querySelector('.combat .actions')?.className, document.querySelector('.paper-wrap.on,.dialogue.on')?.innerText?.slice(0, 80), game.clock.idle], walks: await walks() };
});
check('The fight with three knights fails half way: the save is there, and Kael can walk', fight.foes?.length === 3 && fight.said === 'Something went wrong' && fight.gold === 55 && !fight.bars && fight.walks, fight);
await fresh(); const lost = await ev(async () => { game.startChapter(2, false); void game.playScene(() => new Promise(() => {})); await D.advance(4); const early = title(); await D.advance(3); const said = title(); push('Carry on'); return { early, said, walks: await walks() }; });
check('A scene that waits for nothing is given up after a few seconds', lost.early === '' && lost.said === 'Something went wrong' && lost.walks, lost);
await fresh(); const round = await ev(async () => { game.startChapter(2, false); for (let i = 0; i < 6; i++) { void game.playScene(async () => { throw new Error(`again on purpose ${i}`); }); await D.advance(0.3); if (game.state.mode === 'menu') break; push('Carry on'); } const menu = game.state.mode; push('Carry on'); return { menu, saved: !!game.saves.load(2), main: !!document.querySelector('.menu.title') }; });
check('The same fault again and again ends at the main menu, with the save kept', round.menu === 'menu' && round.saved && round.main, round);
const two = await ev(async () => { game.startChapter(2, false); const order = []; void game.playScene(async () => { order.push('a'); void game.playScene(async () => { order.push('b'); await game.clock.wait(0.5); order.push('b ends'); }); await game.clock.wait(0.5); order.push('a ends'); }); await D.advance(0.7); const between = game.state.mode; await D.advance(1); return { order: order.join(', '), between, mode: game.state.mode, walks: await walks() }; });
check('A scene begun by another follows it', two.order === 'a, a ends, b, b ends' && two.between === 'dialogue' && two.walks, two);

// --- Keys ---
const keys = await ev(async () => {
  const p = game.player; D.key('keydown', 'KeyS'); await D.advance(0.3); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'MetaLeft', key: 'Meta', metaKey: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'MetaLeft', key: 'Meta' })); await D.advance(0.4); // S was let go in between, and a Mac does not say so.
  const still = game.input.isHeld('back'), walksOn = await walks(); D.key('keydown', 'KeyS'); D.key('keydown', 'KeyW'); await D.advance(3); const freed = !game.input.isHeld('back'); D.key('keyup', 'KeyW'); D.key('keyup', 'KeyS'); return { still, walksOn, freed };
});
check('A key that a Mac never reports as let go does not stop Kael', !keys.still && keys.walksOn && keys.freed, keys);

// --- Stuck ---
const stuck = await ev(async () => {
  await walks(); await walks(); await walks(); const p = game.player, c = game.world.collision, gold = game.state.data.gold, walls = [[1, 0, 0.5, 3], [-1, 0, 0.5, 3], [0, 1, 3, 0.5], [0, -1, 3, 0.5]].map(([x, z, w, d]) => c.addBox(p.x + x * 0.62, p.z + z * 0.62, w, d, 0, p.y - 1, p.y + 9)), at = [p.x, p.z];
  let told = ''; const notice = game.hud.notice.bind(game.hud); game.hud.notice = (t, ...a) => { told += t; return notice(t, ...a); }; for (let i = 0; i < 8; i++) { game.camera.yaw = i * Math.PI / 2; await walks(); } const caught = Math.hypot(p.x - at[0], p.z - at[1]) < 1;
  game.pause(); const page = push('I am stuck'), chosen = push('Kael cannot move'), away = Math.hypot(p.x - at[0], p.z - at[1]); game.camera.yaw = 0; const free = await walks() || (game.camera.yaw = Math.PI, await walks()); c.remove(walls); return { caught, told: told.includes('I am stuck'), page, chosen, away: Math.round(away), free, same: game.state.data.gold === gold };
});
check('Walled in: the game says what to do, and one choice frees Kael', stuck.caught && stuck.told && stuck.chosen && stuck.away >= 2 && stuck.free && stuck.same, stuck);
const older = await ev(async () => { const real = Date.now; let t = real(); Date.now = () => t; for (let i = 0; i < 4; i++) { game.state.data.gold = 100 + i; game.save(); t += 200000; } game.pause(); push('I am stuck'); const text = document.querySelector('.menu.on').innerText, chosen = push('Load an earlier save'); Date.now = real; return { chosen, gold: game.state.data.gold, text: text.replace(/\s+/g, ' ').slice(0, 300) }; });
check('An earlier save can be opened', older.chosen && older.gold === 101, older);
const damaged = await ev(() => { const k = 'twin-souls.chapter-two.v1'; localStorage.setItem(k, '{"version":1,"play'); return game.saves.load(2)?.gold ?? null; });
check('A damaged save is replaced by the copy before it', damaged !== null, damaged);
const nowhere = await ev(async () => { game.startChapter(2, false); game.player.x = NaN; await frame(2); const save = JSON.parse(localStorage.getItem('twin-souls.chapter-two.v1')); return { at: Number.isFinite(game.player.x), saved: Number.isFinite(save.player.x), walks: await walks() }; });
check('A place that is not a number is mended, and never saved', nowhere.at && nowhere.saved && nowhere.walks, nowhere);

// --- One place after another ---
const statue = await ev(async () => { game.startChapter(10, false); const d = structuredClone(game.state.data); d.visiting = 9; d.flags.fk_held = true; game.begin(d); await frame(3); return game.cityLife.kings.map((k) => k.model.root.isEnabled()); });
check('On a visit, a statue that has left its place is still away', statue.join() === 'true,true,true,false', statue);
const picture = await ev(async () => { game.startChapter(5, false); for (let i = 0; i < 80 && !game.director.opens; i++) await D.advance(0.1); await D.advance(1.5); const opened = game.director.opens; game.startNew(); await D.advance(3); return { opened, mode: game.state.mode, talk: !!document.querySelector('.dialogue.on') }; });
check('A new game, begun during the first picture of another chapter, is not troubled by it', picture.opened && picture.mode === 'explore' && !picture.talk, picture);

// --- The graphics card ---
const card = await ev(async () => {
  game.scene.render = draw; game.startChapter(2, false); game.state.data.gold = 31; const c = game.engine._gl.getExtension('WEBGL_lose_context'); c.loseContext(); await D.real(300); const said = document.querySelector('.fault')?.innerText ?? '', kept = game.saves.load(2)?.gold, mode = game.state.mode;
  c.restoreContext(); for (let i = 0; i < 60 && document.querySelector('.fault'); i++) await D.real(250); push('Resume'); let drawn = true; try { game.scene.render(); } catch { drawn = false; } game.scene.render = () => {}; return { said, kept, mode, gone: !document.querySelector('.fault'), drawn, walks: await walks() };
});
check('The graphics are taken away and come back', /saved/.test(card.said) && card.kept === 31 && card.mode === 'paused' && card.gone && card.drawn && card.walks, card);

console.log(failed ? `\n${failed} failed` : '\nAll passed'); await browser.close(); await server?.close?.(); server?.httpServer?.close(); process.exit(failed ? 1 : 0);
