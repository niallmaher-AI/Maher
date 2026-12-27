/**
 * Plays the whole prototype in a real browser, twice, and reports on the acceptance tests in the brief.
 * One run saves Corin, frees everyone and explores. The other cuts Corin down and has to find the altar stair.
 * A third run gathers materials and builds a house. A fourth crosses a ravine and climbs a ledge.
 * A fifth climbs the pass in Chapter Two, a sixth plays the fortress, and a seventh the end of the chapter, both ways.
 * An eighth plays Chapter Three from its menu to its end, with the cat and without.
 * A ninth and a tenth play Chapter Four in two halves, and travel back to every earlier place.
 * Three more play Chapter Five: the camp and its first two nights, and then its end, both ways.
 * Four play Chapter Six: the island, the archive, and then the Archivist and the closed shelf, both ways.
 * Four play Chapter Seven: the moor and the quarry, and then the First Cut and what came after, for each sword.
 * Seven play Chapter Eight: the village, the river and the field, with a cat and without, and then each way of meeting the debt.
 * Five play Chapter Ten: the way down, with everything still to put right and with nothing, and then each way that it can end.
 * Others try the fighting, comfort and backup features, a pretend game controller, and time and weather.
 * One watches, skips and leaves the filmed conversations.
 * Another sneaks past patrols, talks to them, and hears what people say about it.
 * Name a run (saved, defeated, side, features, pad, quiet, building, crossing, mountain, fortress, finale, city, under, beneath, camp, dawn, ashes, island, archive, ink, wax, dark, bright, sunny, moth, lamp, lace, served, duel, stood, guest, relief, home, stranger, judged, spared, daughter, late, early, freed, held, crowned, weather or scenes) to do only that one.
 *
 *   npm run build && npm run test:e2e
 *
 * It needs Playwright (npm install --no-save playwright && npx playwright install chromium).
 * Options: SHOTS=folder saves screenshots. URL=http://... tests a server that is already running.
 */
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';

const { chromium } = await import('playwright').catch(() => createRequire(join(process.execPath, '../../lib/node_modules/x.js'))('playwright'));
const root = fileURLToPath(new URL('../..', import.meta.url)), shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const server = process.env.URL ? null : await preview({ root, preview: { port: 4179 }, logLevel: 'error' });
// Ask the server for its address: when several runs start together, each gets its own port.
const url = process.env.URL ?? server.resolvedUrls.local[0];
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

const results = [], errors = [];
const check = (run, id, name, ok, detail = '') => { results.push({ run, id, name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  [${run}] ${id}. ${name}${detail ? `  (${detail})` : ''}`); };

async function open(run, profile) {
  const context = await chromium.launchPersistentContext(profile, { args, viewport: { width: 1280, height: 720 } }), page = context.pages()[0] ?? await context.newPage();
  page.on('pageerror', (e) => errors.push(`[${run}] ${e.stack?.slice(0, 500)}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${run}] ${m.text().slice(0, 300)} ${m.location().url}`); });
  await page.goto(`${url}?debug`); await page.waitForFunction(() => window.game?.engine, null, { timeout: 60000 });
  await page.addScriptTag({ path: join(root, 'tests/e2e/driver.js') });
  await page.evaluate(() => {
    // How each kind of fight is played.
    const can = (ids, id) => ids.includes(id);
    window.P = {
      // Breaks a heavy attack if it can, as the game advises, and otherwise defends against it.
      plain: (c, ids) => {
        const power = ['umbra_strike', 'umbra_whisper'].find((id) => can(ids, id)), open = c.enemies.findIndex((e, i) => c.canBreak(i) && !e.braced);
        if (c.player.stats.health < 45 && can(ids, 'potion')) return 'potion';
        if (open >= 0 && power) { document.querySelectorAll('.combat .foe')[open].click(); return power; }
        return P.steady(c, ids);
      },
      steady: (c, ids) => c.enemies.some((e) => e.health > 0 && e.intent.heavy) ? 'defend' : can(ids, 'umbra_strike') ? 'umbra_strike' : can(ids, 'solara_whisper') ? 'solara_whisper' : 'attack',
      merciful: (c, ids) => ['keepsake', 'umbra_whisper', 'solara_whisper', 'appeal'].find((id) => can(ids, id) && !(id === 'umbra_whisper' && c.enemies[0].health < 36)) ?? (c.player.stats.health < 35 && can(ids, 'potion') ? 'potion' : 'defend'),
      ruthless: () => 'attack',
      vigil: (c, ids) => c.enemies[0].intent.heavy && can(ids, 'solara_shield') ? 'solara_shield' : c.player.stats.health < 65 && can(ids, 'solara_heal') ? 'solara_heal' : 'defend',
      wrath: (c, ids) => c.enemies[0].intent.heavy ? (can(ids, 'umbra_dash') ? 'umbra_dash' : 'defend') : can(ids, 'umbra_strike') ? 'umbra_strike' : 'attack',
      unity: (c, ids) => {
        const s = c.rule.status(c), heavy = c.enemies[0].intent.heavy;
        if (heavy && !s.startsWith('Exposed') && can(ids, 'solara_shield')) return 'solara_shield';
        if (c.player.stats.health < 45) return can(ids, 'solara_heal') ? 'solara_heal' : can(ids, 'potion') ? 'potion' : 'defend';
        if (s.startsWith('The Sun') || s.startsWith('Exposed')) return can(ids, 'umbra_strike') ? 'umbra_strike' : s.startsWith('The Sun') ? 'defend' : 'attack';
        return heavy || c.player.energy.current < 45 ? 'defend' : 'attack';
      },
    };
    /** Goes somewhere on foot, dealing with any patrol met on the way. */
    window.go = async (x, y, z, near) => { for (let i = 0; i < 8; i++) { const r = await D.walk(x, y, z, near); if (r === 'combat' || r === 'dialogue') { if (r === 'dialogue') await D.talk(); if (game.state.mode === 'combat') await settle('plain'); if (game.state.mode === 'explore') continue; } return r; } return 'gave up'; };
    /** Finishes a fight, accepting another attempt if Kael falls. */
    window.settle = async (policy) => { let last, falls = 0; while (game.stats.attributePoints) game.stats.spendPoint(game.stats.attributePoints % 2 ? 'might' : 'vigour'); /* As a player would. */ for (let i = 0; i < 400; i++) { if (game.state.mode === 'combat') last = await D.fight(P[policy]); const again = document.querySelector('.menu.on.defeat button'); if (again) { falls++; again.click(); await D.real(0); } if (game.state.mode === 'explore') break; if (document.querySelector('.dialogue.on button')) await D.talk(); await D.advance(0.1); } return { ...last, falls }; };
    window.act = async (id, answers) => { const i = D.find(id); const w = await go(...i.at, (i.radius ?? 2) * 0.58); return w === 'arrived' ? D.use(id, answers) : `${id}: ${w}`; };
    /** Holds W in one direction until `done` says so: up a ladder, over a bridge. */
    window.climb = async (x, y, z, yaw, done) => { const p = game.player; p.place(x, y, z, yaw); game.camera.yaw = yaw; D.key('keydown', 'KeyW'); for (let i = 0; i < 420 && !done(p); i++) await D.advance(1 / 30); D.key('keyup', 'KeyW'); await D.advance(0.2); return done(p); };
    window.meet = async (id, answers) => { const q = game.story.people.find((p) => p.id === id); if (!q) return `${id} is not here`; let w; for (let i = 0; i < 4; i++) { w = await go(q.actor.x, q.actor.y, q.actor.z, 1.3); if (q.actor.distanceTo(game.player.x, game.player.z) < 1.9) break; } /* People move about. */ if (w !== 'arrived') return `${id}: ${w}`; game.player.place(game.player.x, game.player.y, game.player.z, Math.atan2(q.actor.x - game.player.x, q.actor.z - game.player.z)); await D.advance(0.1); await D.press('KeyE'); if (game.state.mode !== 'dialogue') return `${id}: no conversation`; await D.talk(answers); return 'ok'; };
    /** Opens the page of one chapter, from the first page of the menu. */
    window.chapter = async (word) => { const r = await click('Chapters'); return r === 'ok' ? click(`Chapter ${word}`) : r; };
    window.click = async (text) => { const b = [...document.querySelectorAll('.menu.on button')].find((x) => x.innerText.includes(text)); if (!b || b.disabled) return `no button ${text}`; b.click(); await D.real(0); await D.advance(0.1); return 'ok'; };
  });
  const ev = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { if (!shots) return; await ev(async () => { await Promise.race([game.scene.whenReadyAsync(), D.real(3000)]); D.render(); D.render(); }); await page.screenshot({ path: join(shots, `${run}-${name}.jpg`), type: 'jpeg', quality: 85 }); };
  return { context, page, ev, shot };
}
const all = (list) => list.every((r) => r === 'ok'), bad = (list) => list.filter((r) => r !== 'ok').join('; ');

/** From the great door to the end of the chapter. Shared by both runs. */
async function sanctuary(run, { ev, shot }) {
  const door = await ev(() => act('great_door', ['Set Solara beneath the moon']));
  await ev(() => D.advance(2)); await shot('door');
  const down = await ev(() => act('altar'));
  check(run, 14, 'Discover the ancient Sanctuary', door === 'ok' && down === 'ok' && await ev(() => game.state.has('read_prophecy')), bad([door, down])); await shot('hall');

  await ev(() => go(20, -20, 66, 0.8));
  const light = await ev(async () => {
    const log = []; const m = [0, 1, 2]; // Try mirror positions the way a player would, until the seal is lit.
    outer: for (let a = 0; a < 4; a++) { for (let b = 0; b < 4; b++) { for (let c = 0; c < 4; c++) { if (game.state.has('light_solved')) break outer; const r = await D.useMirror(2); if (r !== 'ok') { log.push(r); break outer; } } if (game.state.has('light_solved')) break outer; const r = await D.useMirror(1); if (r !== 'ok') { log.push(r); break outer; } } if (game.state.has('light_solved')) break outer; await D.useMirror(0); }
    return log.join(';') || 'ok';
  });
  await shot('light'); await ev(async () => { for (let i = 0; i < 60 && game.state.mode !== 'combat'; i++) { if (document.querySelector('.dialogue.on button')) await D.talk(); await D.advance(0.1); } await D.advance(1.5); }); await shot('light-fight');
  const f1 = await ev(() => settle('vigil'));
  const one = await ev(() => game.state.has('trial_light')); console.log(`      Trial of Light: ${light}, ${JSON.stringify(f1)}`);

  const dark = await ev(async () => {
    const w = await go(20, -20, 21, 0.8); if (game.state.mode === 'dialogue') await D.talk(); if (w !== 'arrived') return w;
    const hit = async (i) => { const o = D.find(`obelisk_${i}`); const w2 = await D.walk(...o.at, 1.6); if (w2 !== 'arrived') return `obelisk ${i}: ${w2}`; await D.press('KeyE'); return game.world.broken[i] || game.state.has('shadow_solved') ? 'ok' : `obelisk ${i} stands`; };
    let r = await hit(0); if (r !== 'ok') return r; r = await hit(1); if (r !== 'ok') return r;
    // Across the chasm: run at the edge, jump, and dash in the air.
    r = await D.walk(20, -20, 17.2, 0.5); game.camera.yaw = Math.PI; D.key('keydown', 'KeyW'); D.key('keydown', 'ShiftLeft');
    for (let n = 0; n < 200; n++) { const p = game.player; await D.advance(1 / 60, 1 / 60); if (p.z < 16.1 && p.grounded && p.z > 15) D.key('keydown', 'Space'); if (!p.grounded && p.z < 13.8) { D.tap('KeyQ'); } if (p.z < 9 && p.grounded) break; if (p.y < -24) break; }
    for (const k of ['KeyW', 'ShiftLeft', 'Space']) D.key('keyup', k); await D.advance(0.3);
    if (game.player.z > 9.4) return `did not cross the chasm: ${D.pos()}`;
    return hit(2);
  });
  await shot('shadow'); await ev(async () => { for (let i = 0; i < 60 && game.state.mode !== 'combat'; i++) { if (document.querySelector('.dialogue.on button')) await D.talk(); await D.advance(0.1); } await D.advance(1.5); }); await shot('shadow-fight');
  const f2 = await ev(() => settle('wrath')); console.log(`      Trial of Shadow: ${dark}, ${JSON.stringify(f2)}`);
  const two = await ev(() => game.state.has('trial_shadow'));

  const locked = await ev(() => game.souls.canUse('solara_heal'));
  await ev(async () => { await D.walk(47, -20, 42); if (document.querySelector('.dialogue.on')) await D.talk(); await D.advance(1.5); }); await shot('guardian');
  // One run watches the Guardian's death to the end, and the other skips it. Both must leave the same world behind.
  await ev((skip) => { window.film = { seen: 0, captions: 0, paused: false }; const play = game.cinema.update.bind(game.cinema); let last = null, t = 0;
    game.cinema.update = (dt) => { play(dt); const now = game.cinema.showing; if (!now || now.ending) return; if (!film.seen) { film.seen = 1; film.hud = getComputedStyle(document.querySelector('.hud')).visibility; } t = now.time; film.time = t; const c = document.querySelector('.cinema.speaking .film-words')?.innerText; if (c && c !== last) { last = c; film.captions++; } if (skip && t > 2) D.tap('KeyX'); }; }, run === 'defeated');
  const f3 = await ev(() => settle('unity')); console.log(`      Trial of Unity: ${JSON.stringify(f3)}`);
  const three = await ev(() => game.state.has('trial_unity')); await shot('after-trial');
  await ev(() => D.advance(1.5)); // The camera glides back behind Kael, and its lens with it.
  const film = await ev(() => ({ ...window.film, playing: game.cinema.playing, bars: getComputedStyle(document.querySelector('.cinema')).visibility, lens: game.camera.camera.fov, guardian: game.story.people.some((p) => p.id === 'guardian'), sword: !!game.scene.getTransformNodeByName('standing-sword'), rubble: game.scene.meshes.filter((m) => m.name === 'remains' && m.isEnabled()).length, mode: game.state.mode, lamps: game.world.atmosphere.sources.length }));
  check(run, 'film', run === 'defeated' ? 'The Guardian\'s death scene can be skipped' : 'The Guardian\'s death scene plays to the end', film.seen && (run === 'defeated' ? film.time < 3 : film.time > 18 && film.captions === 2) && !film.playing && film.bars === 'hidden' && film.lens === 0.95 && !film.guardian && film.sword && film.rubble === 1 && film.mode === 'explore', JSON.stringify(film));
  check(run, 15, 'All three trial stages can be completed', one && two && three, `Light ${one}, Shadow ${two}, Unity ${three}`);
  const skills = await ev(() => ({ skills: game.state.data.skills, right: game.inventory.has('solara') && game.inventory.has('umbra'), eclipse: game.souls.canUse('eclipse') }));
  check(run, 16, 'Both swords unlock their basic abilities', !locked && skills.right && ['solara_heal', 'solara_shield', 'umbra_strike', 'umbra_dash'].every((s) => skills.skills.includes(s)), skills.skills.join(', '));
  check(run, 17, 'The combined ultimate remains locked', !skills.eclipse && !skills.skills.includes('eclipse'));
  const home = await ev(async () => { const r = await act('portal'); if (r !== 'ok' && game.state.mode === 'explore') return r; for (let i = 0; i < 40 && !document.querySelector('.menu.on.ending'); i++) { if (document.querySelector('.dialogue.on button')) await D.talk(); await D.advance(0.2); } return document.querySelector('.menu.on.ending')?.innerText ?? 'no ending'; });
  await shot('ending'); console.log(`      Ending: ${home.replace(/\n+/g, ' | ')}`);
  await ev(() => click('Keep exploring')); return home.startsWith('End of Chapter');
}

async function saved() {
  const run = 'saved', profile = mkdtempSync(join(tmpdir(), 'souls-')); let g = await open(run, profile); const { ev, shot } = g;
  check(run, 1, 'The application starts in the browser', await ev(() => !!document.querySelector('.menu.on.title'))); await ev(() => D.advance(0.5)); await shot('title');
  const drawn = await ev(() => { D.render(); const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); D.render(); x.drawImage(document.querySelector('#game'), 0, 0, 32, 32); return new Set(x.getImageData(0, 0, 32, 32).data).size; });
  check(run, 2, 'The 3D scene renders without errors', drawn > 20 && !errors.length, `${drawn} distinct colour values`);
  // Change controls with the real keyboard and mouse.
  const bind = async (action, press) => { await g.page.click(`[data-bind="${action}"]`); await press(); return g.page.innerText('.controls'); }, status = () => g.page.innerText('.menu .feedback');
  await g.page.click('.menu button:text-is("Controls")'); await shot('controls');
  const c1 = await bind('sprintToggle', () => g.page.keyboard.press('f')), c2 = await bind('jump', () => g.page.mouse.click(5, 5, { button: 'right' }));
  await bind('map', () => g.page.keyboard.press('e')); const swapped = await status(); await bind('dash', () => g.page.keyboard.press('5')); const refused = await status(); await shot('controls-waiting'); await g.page.keyboard.press('Escape');
  const stillMenu = await ev(() => game.state.mode === 'menu');
  await g.page.click('.menu button:text-is("Back")'); await ev(() => click('New Game')); await ev(() => click('Normal')); await ev(() => D.advance(1));
  const used = await ev(async () => { const p = game.player, out = {}; await D.press('KeyF'); out.sprint = game.settings.sprint; await D.press('KeyR'); out.oldKeyDead = game.settings.sprint; await D.press('KeyF'); out.hud = document.querySelector('.hud .keys').innerText; return out; });
  await g.page.mouse.move(640, 300); await g.page.mouse.down({ button: 'right' }); await ev(() => D.advance(0.2)); const jumped = await ev(() => game.player.y > 0.2); await g.page.mouse.up({ button: 'right' }); await ev(() => D.advance(1));
  await ev(() => D.press('KeyE')); const mapOpen = await ev(() => game.mapUI.isOpen); await ev(() => D.press('KeyE'));
  await ev(() => D.press('Escape')); await g.page.click('.menu button:text-is("Controls")'); await g.page.click('text=Restore the original'); const back = await g.page.innerText('.controls'); await g.page.click('.menu button:text-is("Back")'); await ev(() => click('Return to main menu'));
  check(run, 'controls', 'Every control can be changed, and the new keys work', c1.includes('F') && c2.includes('Right mouse') && /swapped/.test(swapped) && /number keys/.test(refused) && stillMenu && used.sprint && used.oldKeyDead && /F\s*Sprint/.test(used.hud) && jumped && mapOpen && back.includes('Space') && !back.includes('Right mouse'), JSON.stringify({ swapped, refused, ...used, jumped, mapOpen }));

  // Every sound, as a small speaker would play it (nothing below 250 Hz), must be loud enough to hear and must not distort.
  const loud = await ev(async () => {
    const Live = window.AudioContext, list = [];
    for (const name of ['step', 'swing', 'hit', 'block', 'hurt', 'light', 'heal', 'shadow', 'shatter', 'stone', 'pickup', 'click', 'page', 'level', 'jump', 'encounter', 'good', 'perfect', 'parry', 'tick', 'crow', 'bark', 'growl', 'cluck', 'bleat', 'bell', 'horn', 'knock', 'bird', 'whisper', 'wings', 'crumble']) {
      const line = new OfflineAudioContext(1, 48000 * 1.5, 48000); window.AudioContext = function () { return line; };
      const audio = new game.audio.constructor(); audio.volume = 0.7; audio.musicOn = false; audio.natureVolume = 0; audio.start(); audio.play(name);
      const raw = await line.startRendering(), q = new OfflineAudioContext(1, raw.length, 48000), s = q.createBufferSource(), a = q.createBiquadFilter(), b = q.createBiquadFilter();
      s.buffer = raw; a.type = b.type = 'highpass'; a.frequency.value = b.frequency.value = 250; s.connect(a).connect(b).connect(q.destination); s.start(); const d = (await q.startRendering()).getChannelData(0);
      let best = 0; for (let i = 0; i + 2400 < d.length; i += 2400) { let sum = 0; for (let k = 0; k < 2400; k++) sum += d[i + k] ** 2; best = Math.max(best, sum / 2400); }
      list.push({ name, level: Math.round(10 * Math.log10(best + 1e-12)), peak: raw.getChannelData(0).reduce((m, x) => Math.max(m, Math.abs(x)), 0) });
    }
    window.AudioContext = Live; return list;
  });
  check(run, 'sound', 'Every sound can be heard on small speakers', loud.every((l) => l.level > -33 && l.peak < 1), loud.map((l) => `${l.name} ${l.level} dB`).join(', '));
  // Render 20 seconds of the music and of the background sounds of each place to memory, and measure them. Then use the real switches in Settings.
  const music = await ev(async () => {
    const Live = window.AudioContext, out = {};
    for (const [name, chapter, place, fighting, air, night = 0] of [['village', 1, 'surface', false], ['tunnels', 1, 'tunnels', false], ['sanctuary', 1, 'sanctuary', false], ['fight1', 1, 'surface', true], ['mountain', 2, 'mountain', false], ['fight2', 2, 'mountain', true], ['off', 1, 'surface', false], ['rain', 1, 'surface', false, { rain: 1, wind: 0.75, mist: 0.3 }], ['night', 1, 'peace', false, {}, 1], ['snow', 2, 'mountain', false, { snow: 1, wind: 0.6, mist: 0.35 }]]) for (const part of ['music', 'nature']) {
      const line = new OfflineAudioContext(1, 32000 * 20, 32000); window.AudioContext = function () { return line; };
      const a = new game.audio.constructor(); a.volume = 0; a.musicOn = part === 'music' && name !== 'off'; a.natureVolume = part === 'nature' && name !== 'off' ? 0.5 : 0; a.start(); a.setPlace(chapter, place, fighting); if (air) a.setWeather({ air: { rain: 0, snow: 0, mist: 0, wind: 0.2, ...air }, night }); a.music.tick(20); a.nature.tick(20);
      const d = (await line.startRendering()).getChannelData(0).subarray(32000 * 4); let sum = 0, peak = 0; for (const x of d) { sum += x * x; peak = Math.max(peak, Math.abs(x)); } (out[name] ??= {})[part] = { level: Math.round(10 * Math.log10(sum / d.length + 1e-12)), peak: +peak.toFixed(2) };
    }
    window.AudioContext = Live; return out;
  });
  await ev(() => click('Settings')); await shot('settings');
  const row = (name) => g.page.locator('.menu label', { hasText: name }).locator('input').first();
  await row(/^Music$/).uncheck(); await row('Music volume').fill('0.2'); await row('Nature sounds volume').fill('0.3'); const quiet = await ev(() => [game.audio.musicOn, game.audio.musicVolume, game.audio.natureVolume, game.audio.volume]); await row(/^Music$/).check(); const loudAgain = await ev(() => game.audio.musicOn); await row('Music volume').fill('0.5'); await row('Nature sounds volume').fill('0.5');
  await ev(() => click('Back'));
  const { off, ...places } = music;
  check(run, 'music', 'Every place has its own music and background sounds, and each can be turned down on its own', Object.values(places).every((p) => p.music.level > -36 && p.music.level < -14 && p.music.peak < 0.95 && p.nature.level > -46 && p.nature.level < -20 && p.nature.peak < 0.95) && off.music.level < -90 && off.nature.level < -90 && quiet.join() === 'false,0.2,0.3,0.7' && loudAgain, JSON.stringify(music));
  await ev(() => click('New Game')); await ev(() => click('Start again')); await ev(() => click('Normal')); await ev(() => D.advance(1.5));

  const move = await ev(async () => {
    const p = game.player, out = {}; let z = p.z; D.key('keydown', 'KeyW'); await D.advance(0.5); z = p.z; await D.advance(1); out.walk = p.z - z; D.key('keydown', 'ShiftLeft'); await D.advance(0.5); z = p.z; await D.advance(1); out.run = p.z - z;
    D.key('keyup', 'ShiftLeft'); await D.press('KeyR'); await D.advance(0.5); z = p.z; await D.advance(1); out.toggled = p.z - z; out.shown = document.querySelector('.sprint').innerText.includes('on'); document.querySelector('.sprint').click(); await D.advance(0.5); z = p.z; await D.advance(1); out.off = p.z - z;
    D.key('keyup', 'KeyW'); await D.advance(0.5); let top = p.y; const y = p.y; D.tap('Space'); for (let i = 0; i < 40; i++) { await D.advance(1 / 30); top = Math.max(top, p.y); } out.jump = top - y; out.landed = p.grounded;
    const yaw = game.camera.yaw, canvas = document.querySelector('#game'); canvas.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); window.dispatchEvent(new MouseEvent('mousemove', { movementX: 200 })); await D.advance(0.1); window.dispatchEvent(new MouseEvent('mouseup')); out.turn = Math.abs(game.camera.yaw - yaw); return out;
  });
  check(run, 3, 'Kael walks, runs, jumps and turns the camera', move.walk > 1.5 && move.run > move.walk * 1.4 && move.toggled > move.walk * 1.4 && move.shown && move.off < move.walk * 1.1 && move.jump > 0.6 && move.landed && move.turn > 0.1, Object.entries(move).map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(2) : v}`).join(', '));
  const solid = await ev(async () => {
    // Run at buildings, trees and fences from many directions for a while, and make sure Kael is never inside anything.
    const c = game.world.collision, p = game.player; let worst = 0, sank = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const home = [p.x, p.y, p.z];
    for (let n = 0; n < 60; n++) { let x, z; do { x = rnd() * 120 - 60; z = rnd() * 120 - 60; } while (c.push(x, z, c.terrain(x, z), 0.4).hit); p.place(x, c.terrain(x, z), z); game.camera.yaw = rnd() * 6.28; D.key('keydown', 'KeyW'); D.key('keydown', 'ShiftLeft'); for (let i = 0; i < 90; i++) p.update(1 / 30, game.camera.yaw, false); D.key('keyup', 'KeyW'); D.key('keyup', 'ShiftLeft'); const q = c.push(p.x, p.z, p.y, 0.3); worst = Math.max(worst, Math.hypot(q.x - p.x, q.z - p.z)); sank = Math.min(sank, p.y - c.terrain(p.x, p.z)); }
    p.place(...home); return { worst, sank };
  });
  check(run, 4, 'Collision with buildings and ground is sensible', solid.worst < 0.12 && solid.sank > -0.3, `60 blind runs: deepest overlap ${solid.worst.toFixed(3)} m, lowest point ${solid.sank.toFixed(2)} m`);

  const square = await ev(() => go(0, 0, -7)); await shot('square');
  const finds = await ev(async () => { const r = []; for (const id of ['decree', 'statue', 'well', 'anvil', 'ledger']) r.push(await act(id)); return r; });
  const people = await ev(async () => [await act('cellar', ['pry bar']), await meet('maren', ['still warm', 'about the dead', 'food ration', 'Look after']), await meet('brannoc', ['desert', 'healing potion', 'more of you', 'Whistle'])]); await ev(() => D.advance(0.3));
  const wren = await ev(() => meet('wren', ['digging', 'way under', 'find him']));
  const far = await ev(async () => { const r = []; for (const id of ['farm_chest', 'barn_sacks', 'camp', 'dispatch']) r.push(await act(id)); return r; });
  check(run, 5, 'Kael can enter and explore Harrowmere', square === 'arrived' && await ev(() => game.state.data.discovered.length) > 5, `${await ev(() => game.state.data.discovered.join(', '))}`);
  check(run, 6, 'Interactive objects show prompts and respond', all([...finds, ...people, wren, ...far]), bad([...finds, ...people, wren, ...far]) || `${finds.length + people.length + 1 + far.length} used`);
  await ev(() => D.press('KeyI')); const bag = await ev(() => document.querySelector('.panel.on')?.innerText ?? ''); await shot('inventory'); await ev(() => D.press('KeyI'));
  check(run, 7, 'The inventory shows the equipment', ['Steel Sword', 'Leather', 'Healing Potion', 'Food Ration', 'Rope', 'Basic Tools', 'gold'].every((t) => bag.includes(t)));
  await ev(() => D.press('KeyM')); const map = await ev(() => ({ open: game.mapUI.isOpen, places: game.state.data.discovered, secret: game.state.data.discovered.some((d) => /tunnel|sanct|hall/i.test(d)) })); await shot('map'); await ev(() => D.press('KeyM'));
  check(run, 8, 'The map shows discovered places and keeps secrets', map.open && map.places.length > 5 && !map.secret);

  const at = await ev(async () => { const r = await D.walk(0, 0, 22); return r + game.state.mode; }); await shot('corin');
  // Skip and Back, in the conversation that matters most. The keys need a moment before they are accepted.
  const talk = await ev(async () => {
    const line = () => document.querySelector('.dialogue .box').innerText, press = async (code) => { await D.real(140); D.tap(code); await D.real(20); }, trust = () => game.state.num('corin_trust'), out = {};
    const first = line(); await press('KeyX'); out.stopsAtChoice = document.querySelectorAll('.dialogue .choices button').length === 3 && !/Skip/.test(line()); await press('KeyX'); out.choiceKept = document.querySelectorAll('.dialogue .choices button').length === 3;
    await press('Backspace'); await press('Backspace'); out.back = first.startsWith(document.querySelector('.dialogue .box p').innerText); await press('KeyX'); out.returned = document.querySelectorAll('.dialogue .choices button').length === 3;
    await press('Digit2'); D.key('keydown', 'Digit2', '2'); await D.real(20); const t = trust(); out.chose = t === 20; await press('Backspace'); await press('Backspace'); await press('KeyE'); await press('KeyE'); out.notUndone = trust() === t && /nobody has said that/.test(line()); return out;
  }); await shot('talk');
  check(run, 'talk', 'Skip stops at choices, and Back re-reads without undoing', Object.values(talk).every(Boolean), JSON.stringify(talk));
  await ev(() => D.talk(['too late for you', 'Wren is alive'])); check(run, 9, 'The Lost Villager encounter starts', await ev(() => game.state.mode === 'combat'), at);
  await ev(() => D.advance(1.5)); await shot('corin-fight');
  check(run, 10, 'Combat switches to the turn-based screen', await ev(() => !!document.querySelector('.combat.on .actions button') && !!document.querySelector('.combat.on .foe')));
  const before = await ev(() => game.energy.current), f = await ev(() => settle('merciful'));
  check(run, 11, 'Attacks and available abilities can be used', f.used.some((u) => u.includes('whisper')), `${f.used.join(', ')} in ${f.turns} turns, energy started at ${Math.round(before)}`);
  check(run, 12, 'Corin can be saved', await ev(() => game.state.has('corin_saved') && !game.state.has('corin_lost')), JSON.stringify(f)); await shot('corin-saved');

  const hatch = await ev(async () => { for (let i = 0; i < 90 && !game.state.has('hatch_open'); i++) { const c = game.story.corin; if (Math.hypot(c.x - game.player.x, c.z - game.player.z) > 3) await go(c.x, c.y, c.z, 1.6); await D.advance(0.7); if (game.state.mode === 'dialogue') await D.talk(); } return game.state.has('hatch_open'); }); await shot('hatch');
  const tunnels = await ev(async () => { const r = [await go(-29, -7, 12)]; await D.advance(0.2); r.push(await act('false_wall')); await D.advance(1.5); r.push(await act('hoard')); r.push(await act('store_crate')); return r; }); await shot('tunnels');
  check(run, 13, "Reach the Smugglers' Tunnels through the tavern hatch", hatch && tunnels[0] === 'arrived' && all(tunnels.slice(1)), `Corin opened the hatch: ${hatch}. ${bad(tunnels.slice(1))}`);

  // Saving and restarting the browser completely, in the middle of the game.
  const was = await ev(async () => { const r = await go(-29, -7, 30); await D.press('Escape'); const s = await click('Save game'); const text = document.querySelector('.menu.on').innerText; await click('Controls'); document.querySelector('[data-bind=map]').click(); D.tap('KeyN', 'n'); await click('Back'); return { r, s, pos: D.pos(), gold: game.state.data.gold, flags: Object.keys(game.state.data.flags).length, text }; }); await shot('pause');
  check(run, 18, 'The game can be saved', was.s === 'ok' && was.text.includes('Game saved'), `pause menu: ${was.text.replace(/\n+/g, ', ')}`);
  await g.context.close(); g = await open(run, profile);
  const now = await g.ev(async () => { const c = await click('Continue'); return { c, pos: D.pos(), gold: game.state.data.gold, flags: Object.keys(game.state.data.flags).length, corin: !!game.story.corin, key: document.querySelector('.hud .keys').innerText }; });
  check(run, 19, 'Progress survives closing and restarting the browser', now.c === 'ok' && now.gold === was.gold && now.flags >= was.flags && Math.hypot(now.pos[0] - was.pos[0], now.pos[2] - was.pos[2]) < 0.5 && now.corin && /N\s*Map/.test(now.key), `position ${now.pos}, gold ${now.gold}, ${now.flags} story flags`);

  const end = await sanctuary(run, g);
  const after = await g.ev(async () => { await D.advance(1); return [await meet('corin'), await meet('wren'), await meet('maren')]; }); await g.shot('after');
  check(run, 20, 'No critical errors or broken interactions', end && all(after) && !errors.some((e) => e.startsWith(`[${run}]`)), bad(after) || `ending reached: ${end}`);
  console.log(`      Decisions: ${await g.ev(() => game.state.data.decisions.map((d) => d.text).join(' '))}`);
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

async function defeated() {
  const run = 'defeated', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g;
  await ev(() => click('New Game')); await ev(() => click('Normal')); await ev(() => D.advance(1));
  await ev(async () => { await go(0, 0, -7); await D.walk(0, 0, 22); await D.talk(['Lie down']); }); await ev(() => settle('ruthless'));
  check(run, 12, 'Corin can be defeated instead', await ev(() => game.state.has('corin_lost') && !game.state.has('corin_saved'))); await shot('lost');
  const barred = await ev(async () => { const r = await act('hatch_above'); return r === 'ok' && !game.state.has('hatch_open'); });
  const wren = await ev(async () => { const r = [await act('cellar', ['rafter'])]; await D.advance(0.3); r.push(await meet('wren', ['killed him'])); return r; });
  const altar = await ev(async () => { const r = [await act('journal'), await act('rune_crown'), await act('rune_moon')]; const wrong = !game.state.has('altar_open'); for (const s of ['sun', 'moon', 'blades']) r.push(await act(`rune_${s}`)); await D.advance(4); return { r, wrong, open: game.state.has('altar_open') }; }); await shot('altar');
  const down = await ev(() => go(0, -7, 60));
  check(run, 13, "Reach the Smugglers' Tunnels through the chapel altar", barred && altar.wrong && altar.open && down === 'arrived' && all(wren), `tavern hatch barred: ${barred}, altar: ${bad(altar.r) || 'opened'}, stairs: ${down}, Wren: ${bad(wren) || 'spoken to'}`); await shot('crypt');
  // The hatch can be unbarred from below, which joins the two routes.
  const joined = await ev(async () => { const a = await go(-29, -7, 40); const b = await act('hatch_below'); await D.advance(2); const c = await go(-29, 0, -4); const d = await go(-29, -7, 40); return [a, b, c, d]; });
  check(run, 13, 'The two routes join, and the pitch vents can be passed on foot', joined.join() === 'arrived,ok,arrived,arrived', joined.join(', '));
  const end = await sanctuary(run, g);
  check(run, 20, 'No critical errors or broken interactions', end && !errors.some((e) => e.startsWith(`[${run}]`)), `ending reached: ${end}`);
  console.log(`      Decisions: ${await ev(() => game.state.data.decisions.map((d) => d.text).join(' '))}`);
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** The side stories, the hidden places, the animals, the difficulty settings, the timing and the ambush below. */
async function side() {
  const run = 'side', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile);
  // A save made by the first version of the game, standing in the room where the ambush now is.
  await g.ev((save) => localStorage.setItem('twin-souls.save.v1', save), readFileSync(join(root, 'tests/e2e/old-save.json'), 'utf8').trim()); await g.context.close();
  const n = await open(run, profile), old = await n.ev(async () => {
    const c = await click('Continue'), recap = document.querySelector('.menu.on.story')?.innerText ?? ''; await click('Carry on'); await D.advance(1);
    const out = { c, recap: /Now/.test(recap), gold: game.state.data.gold, quiet: game.state.mode === 'explore', difficulty: game.settings.difficulty };
    await D.walk(-29, -7, 34); await D.walk(-29, -7, 43); out.ambush = game.state.mode; await D.press('Escape'); return out;
  });
  check(run, 'old save', 'A save from the first version still works', old.c === 'ok' && old.recap && old.gold === 33 && old.quiet && old.difficulty === 'normal' && old.ambush === 'combat', JSON.stringify(old));
  await n.context.close(); const h = await open(run, profile); return sideStories(run, h, profile);
}
async function sideStories(run, g, profile) {
  const { ev, shot } = g;
  await ev(() => click('New Game')); await ev(() => click('Start again')); await shot('difficulty'); await ev(() => click('Story')); await ev(() => D.advance(1));
  const chosen = await ev(() => game.settings.difficulty);
  await ev(() => D.press('Escape')); await ev(() => click('Settings')); await g.page.locator('.menu select').filter({ hasText: 'Hard' }).selectOption('hard'); const changed = await ev(() => game.settings.difficulty);
  await g.page.locator('.menu select').filter({ hasText: 'Hard' }).selectOption('normal'); await ev(() => click('Back')); await ev(() => click('Resume'));
  check(run, 'difficulty', 'Difficulty is chosen at the start and can be changed later', chosen === 'story' && changed === 'hard' && await ev(() => game.state.mode === 'explore' && game.settings.difficulty === 'normal'), `${chosen}, then ${changed}`);

  // The same blow, pressed at three different moments.
  const timing = await ev(async () => {
    const out = {}; await go(0, 0, -7); const p = game.story.patrols.find((q) => q.def.id === 'lone_soldier');
    p.actors[0].place(game.player.x, 0, game.player.z + 5); for (let i = 0; i < 300 && !game.stage.current; i++) { if (game.state.mode === 'dialogue') await D.talk(); await D.advance(1 / 30); }
    const ready = async () => { for (let i = 0; i < 900 && !document.querySelector('.combat.on .actions:not(.waiting) button'); i++) { const b = document.querySelector('.paper-wrap.on button'); if (b) { out.lesson = b.closest('.paper-wrap').innerText.includes('Space'); await D.real(130); b.click(); await D.real(0); } await D.advance(1 / 30); } };
    for (const kind of ['none', 'good', 'perfect']) {
      D.timing = kind; await ready(); const c = game.stage.current; c.enemies[0].health = 34; game.state.data.stats.health = 90;
      game.state.data.stats.energy = 20; const e0 = game.energy.current; document.querySelector('.combat [data-action="attack"]').click(); await D.real(0);
      for (let i = 0; i < 200 && c.enemies[0].health === 34; i++) await D.advance(1 / 30); out[kind] = { damage: 34 - c.enemies[0].health, energy: Math.round(game.energy.current - e0) };
    }
    D.timing = 'good'; await settle('plain'); return out;
  });
  check(run, 'timing', 'Better timing does more damage and earns more Spirit Energy', timing.lesson && timing.none.damage < timing.perfect.damage && timing.none.energy > 0 && timing.none.energy < timing.good.energy && timing.good.energy < timing.perfect.energy, JSON.stringify(timing));

  const list = async (ids) => ev(async (names) => { const r = []; for (const id of names) r.push(await act(id)); return r; }, ids);
  // Tam, Maren, the dog and the strongbox.
  const locked = await ev(async () => { await go(26.6, 0, -3.4, 1.2); await D.press('KeyE'); return !game.inventory.has('hauberk'); });
  const first = await ev(async () => [await act('cellar', ['pry bar']), await meet('maren', ['still warm', 'about the dead', 'food ration', 'Look after'])]);
  const tokens = await list(['token_bobbin', 'token_whistle', 'token_band']); await shot('band');
  const tam = await ev(async () => { const r = []; r.push(await meet('tam', ['smithy', 'healer on the east'])); await D.advance(1); return r; }); await shot('tam');
  const names = await ev(async () => { const r = [await meet('maren', ['bobbin'])]; r.push(await act('graves_named')); return r; }); await shot('graves');
  const dog = await ev(async () => { if (!game.inventory.has('ration')) game.inventory.add('ration', 1); const d = game.life.dog; const w = await go(d.x, d.y, d.z, 1.4); game.player.place(game.player.x, game.player.y, game.player.z, Math.atan2(d.x - game.player.x, d.z - game.player.z)); await D.advance(0.1); return [w, document.querySelector('.prompt.on')?.innerText]; }); await shot('dog');
  await ev(async () => { await D.press('KeyE'); await D.advance(0.5); }); const box = await list(['strongbox']); await shot('strongbox');
  const follow = await ev(async () => { await go(30, 0, 12); const p = game.player, near = game.life.dog.distanceTo(p.x, p.z); await go(47, 0, 1); let sat = false; for (let i = 0; i < 40 && !sat; i++) { await D.advance(0.2); sat = game.life.dog.resting; } return { near: +near.toFixed(1), sat }; }); await shot('sniff');
  check(run, 'dog', 'The smith\'s dog can be won over, follows Kael and finds secrets', dog[0] === 'arrived' && /food/.test(dog[1] ?? '') && follow.near < 9 && follow.sat, JSON.stringify([dog, follow]));

  const secrets = [];
  const ewe = [...await list(['secret_tree', 'secret_mill']), ...await list(['bee_letter'])]; await shot('mill');
  const cut = await ev(async () => { const r = await act('ewe'); await D.advance(2); return [r]; }); await shot('ewe');
  const letter = await ev(async () => { const r = [await meet('brannoc', ['desert', 'healing potion', 'letter'])]; if (!game.state.has('letter_given')) r.push(await meet('brannoc', ['letter'])); return r; });
  for (const id of ['yard', 'hearth', 'box', 'shrine']) { await ev(() => { for (const x of ['ration', 'tools']) if (!game.inventory.has(x)) game.inventory.add(x, 1); }); secrets.push(...await list([`secret_${id}`])); await shot(id); }
  const hesper = await ev(async () => { const r = [await meet('hesper', ['last see', 'song'])]; if (!game.state.has('ewe_thanked')) r.push(await meet('hesper')); return r; }); await shot('hesper');
  const quests = await ev(() => game.quests.sideStories()); await ev(() => D.press('KeyI')); await shot('stories'); await ev(() => D.press('KeyI'));
  const chores = [...first, ...tokens, ...tam, ...names, ...box, ...ewe, ...cut, ...letter, ...hesper];
  check(run, 'side stories', 'All five side stories can be finished on foot', locked && all(chores) && quests.length === 5 && quests.every((q) => q.done), bad(chores) || quests.map((q) => q.title).join(', '));

  // Down below: Kael must be well inside the room before the two of them jump.
  const ambush = await ev(async () => {
    game.state.set('hatch_open'); game.world.sync(true); const p = game.player; p.place(-29, -7, 30, 0); await D.advance(0.3); await go(-29, -7, 36.5, 0.6); await D.advance(1); const calm = game.state.mode === 'explore';
    await D.walk(-29, -7, 43); const foes = game.story.patrols.find((q) => q.def.id === 'tunnel_dead').actors, inside = p.z - 36; let top = -7; for (let i = 0; i < 90; i++) { await D.advance(1 / 30); top = Math.max(top, ...foes.map((a) => a.y)); }
    const cam = game.camera.camera.position; return { calm, mode: game.state.mode, inside: +inside.toFixed(1), stand: +(p.z - 36).toFixed(1), camera: +(cam.z - 36).toFixed(1), leap: +(top + 7).toFixed(1) };
  }); await shot('ambush'); await ev(() => settle('plain'));
  check(run, 'ambush', 'Kael is well inside the crossing before the enemies leap out', ambush.calm && ambush.mode === 'combat' && ambush.inside > 3.5 && ambush.stand > 3.5 && ambush.camera > 1 && ambush.leap > 1, JSON.stringify(ambush));
  secrets.push(...await list(['secret_niche'])); await shot('niche'); secrets.push(...await list(['secret_roll'])); await shot('roll');
  check(run, 'secrets', 'All eight hidden places can be reached and used', all(secrets) && ewe.every((r) => r === 'ok'), bad([...secrets, ...ewe]));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** What the research added: breaking heavy attacks, timing help, fighting again, the swords' pull, comfort, and backups. */
async function features() {
  const run = 'features', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot, page } = g;
  await ev(() => click('New Game')); await ev(() => click('Normal')); await ev(() => D.advance(1));
  const pull = await ev(async () => { const n = game.scene.particleSystems.length; game.scene.useConstantAnimationDeltaTime = true; await D.press('KeyF'); for (let i = 0; i < 24; i++) { await D.advance(1 / 30); D.render(); } const out = { text: document.querySelector('.thought.on')?.innerText, sparks: game.scene.particleSystems.length - n }; game.settings.marker = false; await D.advance(0.1); out.hidden = getComputedStyle(document.querySelector('.marker')).display === 'none'; game.settings.marker = true; return out; }); await shot('pull'); await ev(() => { game.scene.useConstantAnimationDeltaTime = false; });
  check(run, 'pull', 'The swords show the way when asked, with or without the compass marker', /That way/.test(pull.text) && pull.sparks > 0 && pull.hidden, JSON.stringify(pull));

  await ev(() => D.press('Escape')); await ev(() => click('Settings')); await shot('settings'); await ev(() => click('Reading and comfort'));
  const small = await ev(() => parseFloat(getComputedStyle(document.body).fontSize)); await page.locator('.menu select').selectOption('1.4'); await page.locator('.menu label', { hasText: 'Plain lettering' }).locator('input').check(); await page.locator('.menu label', { hasText: 'Camera shake' }).locator('input').uncheck(); await shot('comfort');
  const big = await ev(() => { game.camera.bump(1); return { size: parseFloat(getComputedStyle(document.body).fontSize), font: getComputedStyle(document.querySelector('.menu h1')).fontFamily, shake: game.camera.shake }; });
  await ev(() => click('Back')); await ev(() => click('Back')); await ev(() => click('Resume')); await ev(() => D.advance(0.2)); await shot('large-hud');
  check(run, 'comfort', 'Text can be larger and plain, and the camera can be kept still', Math.abs(big.size / small - 1.4) < 0.01 && !/Cinzel/.test(big.font) && big.shake < 0.01, JSON.stringify({ small, ...big }));

  // Automatic quality is the default and gives something up when the game is slow. A choice in Settings is left alone.
  const quality = await ev(() => {
    const slow = () => { for (let i = 0; i < 400; i++) game.watchSpeed(game.graphics.includes('step 1 ') || game.settings.quality !== 'auto' ? 1 / 20 : 1 / 58); return game.graphics; }, base = () => game.world.atmosphere.picture.base, set = (q) => { game.settings.quality = q; game.applySettings(); };
    const first = game.graphics, later = slow(), given = game.world.atmosphere.picture.sharp; set('medium'); const chosen = `${slow()} ${base()}`; game.settings.autoStep = 0; set('auto'); return { first, later, given, chosen, back: game.graphics };
  });
  check(run, 'quality', 'Graphics quality looks after itself, and leaves a choice alone', quality.first.includes('step 1') && !quality.later.includes('step 1 ') && quality.given < 1 && quality.chosen === 'medium medium' && quality.back.includes('step 1'), JSON.stringify(quality));
  // The speed test hides what it draws, can be stopped, and touches no saved game.
  const speed = await ev(async () => {
    const saves = () => Object.keys(localStorage).filter((k) => /save|chapter/.test(k)).map((k) => localStorage.getItem(k)).join(), here = [game.player.x, game.player.z], turn = async () => { for (let i = 0; i < 40; i++) { game.speedTest.frame(0.1); await D.real(1); } };
    game.save(); const before = saves(); game.toMenu(); await click('Settings'); const opened = await click('Test this Mac'); await turn(); const running = game.speedTest.running, title = document.querySelector('.menu.testing h1')?.innerText; await click('Stop'); for (let i = 0; i < 100 && game.speedTest.running; i++) { await turn(); await D.real(100); }
    const out = { opened, running, title, stopped: !game.speedTest.running, same: before === saves(), film: !!game.camera.film }; await D.real(50); game.continueGame(1); game.camera.snap(); await D.advance(0.5); return { ...out, back: Math.hypot(game.player.x - here[0], game.player.z - here[1]) < 0.5 && game.state.mode === 'explore' };
  });
  check(run, 'speed test', 'The speed test can be stopped and changes no saved game', speed.opened === 'ok' && speed.running && speed.title && speed.stopped && speed.same && !speed.film && speed.back, JSON.stringify(speed));

  // The yellow star turns with the camera, and waits at the edge when the way is behind.
  const star = await ev(async () => { const m = document.querySelector('.marker'), at = async (turn) => { const t = game.quests.target, p = game.player; game.camera.yaw = Math.atan2(t[0] - p.x, t[2] - p.z) + turn; await D.advance(1 / 30); return parseFloat(m.style.left); }; return { ahead: await at(0), left: await at(0.6), behind: await at(2.5), colour: getComputedStyle(m, '::before').backgroundColor, name: m.title }; });
  await ev(() => { game.settings.textSize = 1; game.settings.plainText = false; game.applySettings(); game.camera.yaw = 0; return D.advance(0.1); }); await shot('star');
  check(run, 'star', 'A yellow star on the compass shows where the story goes next', Math.abs(star.ahead - 50) < 0.5 && star.left < 40 && star.behind < 5 && star.colour === 'rgb(255, 217, 46)', JSON.stringify(star));
  await ev(() => { game.settings.textSize = 1.4; game.settings.plainText = true; game.applySettings(); });

  await ev(() => {
    /** Brings the lone soldier to Kael and waits for the player's turn. */
    window.meetSoldier = async () => { const p = game.story.patrols.find((q) => q.def.id === 'lone_soldier'), k = game.player; p.calm = 0; p.actors[0].place(k.x, 0, k.z + 5); for (let i = 0; i < 300 && !game.stage.current; i++) { if (game.state.mode === 'dialogue') await D.talk(); await D.advance(1 / 30); } };
    window.ready = async () => { for (let i = 0; i < 900 && !document.querySelector('.combat.on .actions:not(.waiting) button') && !document.querySelector('.menu.on.defeat'); i++) { const b = document.querySelector('.paper-wrap.on button'); if (b) { await D.real(130); b.click(); await D.real(0); } await D.advance(1 / 30); } };
    /** Makes the soldier prepare his heavy attack, then takes one action. */
    window.heavy = async (action, timing) => { await ready(); const c = game.stage.current, e = c.enemies[0]; e.health = e.maxHealth = 200; e.braced = action === 'solara_whisper'; e.intent = e.def.moves.find((m) => m.heavy); game.combatUI.intents(); game.state.data.stats.health = 80; game.state.data.stats.energy = 60; const out = { advice: document.querySelector('.combat .status').innerText }; if (window.pictures) return out; D.timing = timing; document.querySelector(`.combat [data-action="${action}"]`).click(); await D.real(0); for (let i = 0; i < 400 && !document.querySelector('.combat.on .actions:not(.waiting) button'); i++) { await D.advance(1 / 30); const shown = document.querySelector('.combat .intent')?.innerText ?? ''; if (/^Staggered/.test(shown)) out.how = 'broken'; else if (/^Weakened/.test(shown)) out.how = 'weakened'; if (game.combatUI.ring.remaining !== null) out.ring = true; } out.lost = 80 - Math.round(game.stats.health); return out; };
  });
  const broken = await ev(async () => { game.state.set('swords_stirred'); await go(0, 0, -7); await meetSoldier(); window.pictures = true; const a = await heavy('attack'); window.pictures = false; return a; }); await shot('large-fight');
  await ev(() => { game.settings.textSize = 1; game.settings.plainText = false; game.applySettings(); }); await shot('advice');
  const breaks = await ev(async () => ({ power: await heavy('umbra_whisper', 'none'), perfect: await heavy('attack', 'perfect'), plain: await heavy('attack', 'none'), braced: await heavy('solara_whisper', 'none') }));
  check(run, 'break', 'A sword\'s power breaks a heavy attack once, a perfect strike weakens it, and an enemy that has learned braces itself', /breaks it/.test(broken.advice) && breaks.power.how === 'broken' && breaks.power.lost === 0 && breaks.perfect.how === 'weakened' && breaks.perfect.lost > 0 && !breaks.plain.how && breaks.plain.lost > breaks.perfect.lost && /learned/.test(breaks.braced.advice) && breaks.braced.how === 'weakened' && breaks.braced.lost > 0, JSON.stringify(breaks));
  const auto = await ev(async () => { const pressed = D.presses; const none = await heavy('defend', 'none'); game.settings.timingHelp = 'auto'; const r = await heavy('defend', 'none'); return { ...r, none: none.lost, pressed: D.presses - pressed }; });
  check(run, 'help', 'With automatic timing there is no ring and no key, and blows count as good', !auto.ring && auto.pressed === 0 && auto.lost > 0 && auto.lost < auto.none, JSON.stringify(auto));

  const fall = async () => ev(async () => { await ready(); game.state.data.stats.health = 1; game.stage.current.enemies[0].health = 200; D.timing = 'none'; document.querySelector('.combat [data-action="attack"]').click(); await D.real(0); for (let i = 0; i < 400 && !document.querySelector('.menu.on.defeat'); i++) await D.advance(1 / 30); return document.querySelector('.menu.on.defeat')?.innerText ?? ''; });
  await ev(() => { game.settings.timingHelp = 'off'; }); const lost = await fall(); await shot('defeat');
  const again = await ev(async () => { await click('with more time'); await ready(); return { fighting: !!game.stage.current && game.state.mode === 'combat', help: game.settings.timingHelp, health: game.stats.health, foe: game.stage.current?.enemies[0].health }; });
  await fall(); const left = await ev(async () => { await click('Step away'); await D.advance(1); return { mode: game.state.mode, beaten: game.state.has('beat_lone_soldier'), far: Math.hypot(game.story.patrols.find((q) => q.def.id === 'lone_soldier').actors[0].x - game.player.x, 48 - game.player.z) > 9 }; });
  check(run, 'again', 'After losing, the same fight can be tried again at once, made easier, or left', /Fight again/.test(lost) && again.fighting && again.help === 'wide' && again.health > 40 && again.foe === 64 && left.mode === 'explore' && !left.beaten && left.far, JSON.stringify({ again, left }));

  // A tester's notes, typed with the real keyboard: letters that are also game keys must only be typed.
  await ev(() => D.advance(0.2)); await page.keyboard.press('KeyN'); await page.keyboard.type('Bim! I am stuck'); await shot('note'); const typed = await page.inputValue('.menu textarea');
  await page.keyboard.press('Escape'); const away = await ev(() => game.state.mode); await page.keyboard.press('KeyN'); const draft = await page.inputValue('.menu textarea'); await page.selectOption('.menu.note select', 'confusing'); await ev(() => click('Keep this note'));
  const inTalk = await ev(async () => { void game.playScene(async () => { await game.dialogueUI.show({ who: 'Maren', text: 'Sit down before you fall down.' }, []); game.dialogueUI.hide(); }); await D.real(130); D.tap('KeyN'); return game.state.mode; }); await page.keyboard.type('Typo here'); await ev(() => click('Keep this note')); const resumed = await ev(async () => { const m = game.state.mode; await D.talk(); await D.advance(0.2); return m; });
  await ev(() => D.press('Escape')); await ev(() => click('My notes')); await shot('notes'); const [notesFile] = await Promise.all([page.waitForEvent('download'), page.click('.menu button:text-is("Save all notes to a file")')]); await notesFile.saveAs(join(profile, 'notes.md')); const notes = readFileSync(join(profile, 'notes.md'), 'utf8'); if (shots) writeFileSync(join(shots, 'notes.md'), notes);
  await ev(() => click('Back')); await ev(() => click('Resume')); await ev(() => D.advance(0.2));
  check(run, 'notes', 'A tester can write notes anywhere, and save them all to one file', typed === 'Bim! I am stuck' && away === 'explore' && draft === typed && inTalk === 'paused' && resumed === 'dialogue' && /Confusing \(1\)[^]*Bim! I am stuck/.test(notes), JSON.stringify({ typed, away, draft, inTalk, resumed }));
  check(run, 'notes-file', 'Each note says where Kael was and what he was doing', /Bug \(1\)/.test(notes) && /Sit down before you fall down/.test(notes) && /Where: Chapter One, .*Objective: /s.test(notes), notes.replace(/\n/g, ' | ').slice(0, 500));

  // To a file, then everything the browser knows is deleted, then back from the file.
  const gold = await ev(async () => { game.settings.timingHelp = 'off'; game.state.data.gold = 123; game.save(); await D.press('Escape'); await click('The story so far'); return game.state.data.gold; }); await shot('story');
  await ev(() => click('Back')); await ev(() => click('Return to main menu')); await ev(() => click('Back up my progress'));
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('.menu button:text-is("Save to a file")')]), path = join(profile, 'backup.json'); await download.saveAs(path); await shot('backup');
  await ev(() => { localStorage.clear(); game.toMenu(); }); const empty = await ev(() => click('Continue')); await ev(() => click('Back up my progress'));
  const junk = join(profile, 'junk.json'); writeFileSync(junk, '{"game":"other"}'); await page.setInputFiles('.menu input[type=file]', junk); await page.waitForSelector('.menu .feedback'); const refused = await page.innerText('.menu .feedback');
  const aged = JSON.parse(readFileSync(path, 'utf8')); for (const s of aged.saves) s.savedAt -= 864e5; writeFileSync(path, JSON.stringify(aged));
  await page.setInputFiles('.menu input[type=file]', path); await page.waitForFunction(() => /is back/.test(document.querySelector('.menu .feedback')?.innerText ?? '')); await ev(() => click('Back')); await ev(() => click('Continue'));
  const recap = await ev(() => document.querySelector('.menu.on.story')?.innerText ?? ''); const back = await ev(async () => { await click('Carry on'); await D.advance(0.3); return { mode: game.state.mode, gold: game.state.data.gold }; });
  check(run, 'backup', 'Progress can be saved to a file and brought back, and a wrong file is refused', /no button/.test(empty) && /Nothing was changed/.test(refused) && back.gold === gold && back.mode === 'explore', JSON.stringify({ empty, refused, back }));
  check(run, 'recap', 'After a day away, the game opens with the story so far', /came back to Harrowmere/.test(recap) && /Now/.test(recap), recap.replace(/\n+/g, ' | ').slice(0, 200));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** Plays with a pretend controller: menus, walking, a conversation page, a fight and building. No keys are pressed by the test. */
async function pad() {
  const run = 'pad', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g;
  await ev(() => {
    const pad = window.PAD = { id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => [pad];
    window.hit = async (i, wait = 0.3) => { pad.buttons[i] = { pressed: true, value: 1 }; await D.advance(1 / 30); pad.buttons[i] = { pressed: false, value: 0 }; await D.advance(1 / 30); await D.real(0); await D.advance(wait); };
    window.focused = () => document.activeElement?.innerText?.trim() ?? '';
    /** Moves down until the wanted entry is chosen, then presses A. */
    window.pickPad = async (text) => { for (let i = 0; i < 30; i++) { if (focused().includes(text)) { await hit(0); return 'ok'; } await hit(13); } return `never reached ${text}`; };
  });
  const menu = await ev(async () => { const a = await pickPad('Settings'); const s = document.querySelector('.menu select'); for (let i = 0; i < 10 && document.activeElement !== s; i++) await hit(13); const was = s.value; await hit(15); const changed = s.value; await hit(14); await hit(1); return { a, was, changed, back: !!document.querySelector('.menu.title') }; });
  await shot('menu');
  const begun = await ev(async () => { const r = [await pickPad('New Game'), await pickPad('Normal')]; await D.advance(1); return { r, mode: game.state.mode, keys: document.querySelector('.keys').innerText.replace(/\s+/g, ' ') }; });
  check(run, 'menus', 'Menus and settings work from the controller', menu && menu.a === 'ok' && menu.was !== menu.changed && menu.back && begun.mode === 'explore', JSON.stringify({ menu, begun }));

  const walk = await ev(async () => {
    const p = game.player, z0 = p.z, yaw0 = game.camera.yaw; PAD.axes[1] = -0.55; await D.advance(1); const slow = game.player.speed; PAD.axes[1] = -1; await D.advance(1); const fast = game.player.speed; const went = p.z - z0; PAD.axes[1] = 0.1; await D.advance(0.6); const rest = game.player.speed;
    PAD.axes[2] = 1; await D.advance(0.5); PAD.axes[2] = 0; const turned = game.camera.yaw - yaw0; game.camera.yaw = 0;
    PAD.buttons[0] = { pressed: true, value: 1 }; await D.advance(0.2); const jumped = !p.grounded; PAD.buttons[0] = { pressed: false, value: 0 }; await D.advance(1.2);
    await hit(12); const bag = game.inventoryUI.isOpen, chosen = !!document.activeElement.closest('.inventory'); await hit(1); const closed = game.state.mode; await hit(8); const map = game.mapUI.isOpen; return { slow, fast, went, rest, turned, jumped, bag, chosen, closed, map };
  }); await shot('map');
  await ev(() => hit(8)); await shot('explore');
  check(run, 'walk', 'The sticks walk at any speed and turn the camera, and the buttons jump and open the panels', walk.slow > 0.5 && walk.slow < walk.fast * 0.8 && walk.went > 1 && walk.rest < 0.1 && walk.turned > 0.5 && walk.jumped && walk.bag && walk.chosen && walk.closed === 'explore' && walk.map, JSON.stringify(walk));

  const low = await ev(async () => { await hit(11); const down = game.player.sneaking; await hit(11); return down && !game.player.sneaking; });
  check(run, 'sneak', 'Pressing the right stick sneaks, and stands up again', low);

  // A fight from start to finish. The ring is answered with the A button.
  const fight = await ev(async () => {
    game.state.set('swords_stirred'); D.timing = 'none'; const q = game.story.patrols.find((x) => x.def.id === 'lone_soldier'), k = game.player; q.calm = 0; k.place(0, 0, -7); q.actors[0].place(0, 0, -2); let perfect = 0, turns = 0, lesson = false, label = '';
    for (let i = 0; i < 6000 && !(turns && game.state.mode === 'explore'); i++) {
      const r = game.combatUI.ring.remaining;
      if (r !== null && game.combatUI.onPress) { label = document.querySelector('.ring-key').innerText; if (r <= 1 / 60 + 0.02) { PAD.buttons[0] = { pressed: true, value: 1 }; await D.advance(1 / 60, 1 / 60); PAD.buttons[0] = { pressed: false, value: 0 }; perfect++; } }
      else if (document.querySelector('.paper-wrap.on')) { lesson = true; await D.real(130); await hit(0); }
      else if (document.querySelector('.combat.on .actions:not(.waiting) button')) { await D.advance(0.4); if (document.activeElement.classList.contains('act')) { if (turns === 1) window.fightFocus = document.activeElement.innerText; turns++; await hit(0, 0); } }
      else if (document.querySelectorAll('.dialogue.on .choices button').length > 1) await D.talk(); // Words are tested elsewhere: choose to fight.
      else if (document.querySelector('.dialogue.on button')) { await D.real(130); await hit(0); }
      await D.advance(1 / 60, 1 / 60);
    }
    return { mode: game.state.mode, turns, perfect, lesson, label, beaten: game.state.has('beat_lone_soldier') };
  });
  check(run, 'fight', 'A whole fight can be won with the controller', fight.beaten && fight.perfect > 1 && /^A:/.test(fight.label), JSON.stringify(fight));

  // Several answers: the first press only chooses, the second answers.
  const talk = await ev(async () => { const said = game.dialogueUI.show({ who: 'Test', text: 'Which?' }, [{ text: 'One' }, { text: 'Two' }]); game.state.mode = 'dialogue'; await D.real(130); await D.advance(0.4); await hit(0); const first = document.activeElement.innerText, open = game.dialogueUI.open; await hit(13); await hit(0); const answer = await Promise.race([said, D.real(500)]); game.dialogueUI.hide(); game.state.mode = 'explore'; await D.advance(0.2); return { first, open, answer: answer?.text }; });
  check(run, 'talk', 'An answer is never given by the first press', /One/.test(talk.first) && talk.open && talk.answer === 'Two', JSON.stringify(talk));

  const built = await ev(async () => { game.useAsBuildingSite(); game.inventory.add('timber', 40); game.player.place(-14, 0, -6); game.camera.yaw = 0; game.camera.pitch = 0.5; await D.advance(0.3); await hit(13); const on = game.build.active, before = game.build.tool; await hit(5); const next = game.build.tool; await hit(4); const page = game.build.page; await hit(6); const turned = game.build.page; await hit(6); let n = 0; for (let i = 0; i < 12 && !(n = game.build.plan.pieces.length); i++) { game.camera.yaw = i * 0.5; await D.advance(0.1); await hit(2, 0.05); } window.building = 1; return { on, before, next, page, turned, n }; }); await shot('building');
  await ev(() => hit(1)); const done = await ev(() => game.build.active);
  check(run, 'build', 'Building works from the controller', built.on && built.before !== built.next && built.page !== built.turned && built.n === 1 && !done, JSON.stringify({ ...built, done }));

  const swap = await ev(async () => { const prompt = () => document.querySelector('.keys').innerText.replace(/\s+/g, ' '); PAD.id = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'; await hit(9); const paused = game.state.mode; const sony = prompt(); await hit(1); return { paused, sony, after: game.state.mode }; });
  await g.page.keyboard.press('KeyL'); const back = await ev(async () => { const now = document.querySelector('.keys').innerText.replace(/\s+/g, ' '); return { now, pad: document.documentElement.classList.contains('pad') }; });
  check(run, 'labels', 'The screen shows the buttons of the controller in use, and keys again when a key is pressed', swap.paused === 'paused' && /Options/.test(swap.sony) && swap.after === 'explore' && /Esc/.test(back.now) && !back.pad, JSON.stringify({ swap, back }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** Gathers materials, builds a two-storey house by aiming the camera, walks through it, and takes some of it down. */
/** Gives the page a way to build as a player does. Shared by the runs that build. */
function builderHands() {
  const pages = [['floor', 'wall', 'stone_wall', 'doorway', 'window', 'stairs', 'roof', 'fence', 'campfire'], ['bridge', 'ramp', 'ladder', 'stairs', 'floor', 'fence'], ['barricade', 'wall', 'stone_wall', 'doorway', 'window', 'fence', 'campfire', 'ladder']];
  /** Stands somewhere, looks at the place where a piece should go, and presses the keys. Returns 'ok' or what went wrong. */
  window.put = async (kind, x, z, level, turn, from, base = 0) => {
    const b = game.build, p = game.player, c = game.camera, name = `${kind} ${x},${z},${level * 2.5 + base}`;
    if (from) p.place(from[0], from[1], from[2]);
    if (!b.active) await D.press('KeyB'); for (let i = 0; i < pages.length && !pages[b.page].includes(kind); i++) await D.press('KeyG'); await D.press(`Digit${pages[b.page].indexOf(kind) + 1}`);
    const def = { floor: [0.06, 0], stairs: [1.1, 1], fence: [0.55, 0], barricade: [0.55, 0], campfire: [0.2, 0], bridge: [0.06, 0], ramp: [0.5, 0], ladder: [1.25, -0.2] }[kind] ?? [1.25, 0], dir = [[0, 1], [1, 0], [0, -1], [-1, 0]][turn], mx = x + dir[0] * def[1], mz = z + dir[1] * def[1], my = base + level * 2.5 + def[0];
    for (let i = 0; i < 40; i++) { const e = c.camera.position; c.yaw = Math.atan2(mx - e.x, mz - e.z); c.pitch = Math.max(-0.55, Math.min(1.15, -Math.atan2(my - e.y, Math.hypot(mx - e.x, mz - e.z)))); await D.advance(1 / 30); if (b.target && b.turn !== turn) await D.press('KeyT'); }
    const t = b.target; if (!b.active) return `${name}: building closed, mode ${game.state.mode}, at ${D.pos()}`; if (!t || t.x !== x || t.z !== z || Math.abs(t.base + t.level * 2.5 - base - level * 2.5) > 0.01) return `${name}: aimed at ${JSON.stringify(t)}, ${b.problem}`; if (b.problem) return `${name}: ${b.problem}`;
    const n = b.plan.pieces.length; await D.press('KeyE'); return b.plan.pieces.length === n + 1 ? 'ok' : `${name}: not placed`;
  };
}

/**
 * Bridges, ramps, ladders and hillsides. Chapter One has no ravine, so this run digs one in a clear part of the village, and
 * raises a ledge five metres high beside it. Only the test's copy of the world is changed.
 */
async function crossing() {
  const run = 'crossing', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g;
  await ev(() => click('New Game')); await ev(() => click('Normal')); await ev(() => D.advance(1)); await ev(builderHands); await ev(() => game.useAsBuildingSite());
  const spot = await ev(() => {
    const c = game.world.collision, b = game.build; let at = null;
    for (let r = 14; r < 64 && !at; r += 2) for (let a = 0; a < 6.28 && !at; a += 0.1) { const x = Math.round(Math.cos(a) * r / 2) * 2, z = Math.round(Math.sin(a) * r / 2) * 2, area = { minX: x - 6, maxX: x + 6, minZ: z - 9, maxZ: z + 9, bottom: 0, top: 6 }; if (!b.site.blocked(area) && !b.site.reserved(area)) at = [x, z]; }
    game.story.patrols.forEach((p) => { p.calm = 1e9; }); // This run is about building, not fighting.
    if (!at) return null; const [x, z] = at, old = c.terrain, shape = (px, pz) => (px > x - 5 && px < x + 7 && pz > z - 4 && pz < z + 4 ? -14 : px > x - 5 && px < x + 7 && pz >= z + 8 && pz < z + 14 ? 5 : null);
    c.terrain = (px, pz) => shape(px, pz) ?? old(px, pz);
    const m = game.scene.getMeshByName('ground'), v = m.getVerticesData('position'); for (let i = 0; i < v.length; i += 3) { for (const e of [-4, 4, 8]) if (Math.abs(v[i + 2] - z - e) < 0.68 && Math.abs(v[i] - x - 1) < 7) v[i + 2] = z + e + (e === 8 ? 0.02 : e > 0 ? -0.01 : 0.01); const h = shape(v[i], v[i + 2]); if (h !== null) v[i + 1] = h; } m.setVerticesData('position', v); game.world.vegetation.clearGrass([{ minX: x - 6, maxX: x + 8, minZ: z - 5, maxZ: z + 15 }]);
    game.inventory.add('timber', 200); game.inventory.add('stone', 40); return at;
  });
  if (!spot) { check(run, 'site', 'There is room for the test ravine', false); return; }
  const bridge = await ev(async ([x, z]) => {
    const p = game.player, out = {}, before = game.inventory.count('timber');
    out.early = await put('bridge', x + 1, z + 1, 0, 0, [x + 1, 0, z - 4.6]);
    out.list = []; for (let i = 0; i < 4; i++) out.list.push(await put('bridge', x + 1, z - 3 + i * 2, 0, 0, [x + 1, i ? 0.12 : 0, z - 4.6 + (i ? i * 2 - 0.4 : 0)]));
    out.cost = before - game.inventory.count('timber'); await D.press('KeyB');
    p.place(x + 1, 0, z - 6, 0); game.camera.yaw = 0; D.key('keydown', 'KeyW'); let low = 9; for (let i = 0; i < 160 && p.z < z + 5; i++) { await D.advance(1 / 30); low = Math.min(low, p.y); } D.key('keyup', 'KeyW'); out.low = low; out.over = p.z >= z + 5; return out;
  }, spot);
  check(run, 'bridge', 'A bridge crosses the ravine from one bank, for 12 timber, and carries Kael', all(bridge.list) && bridge.cost === 12 && bridge.over && bridge.low > -0.05 && bridge.early !== 'ok', JSON.stringify(bridge));
  await ev(async ([x, z]) => { game.player.place(x - 3, 0, z - 6.5, 0.6); game.camera.yaw = 0.7; game.camera.pitch = 0.3; await D.advance(1.5); }, spot); await shot('bridge');
  const hold = await ev(async ([x, z]) => {
    const b = game.build, p = game.player, out = {}; await D.press('KeyB'); await D.press('Digit0'); p.place(x + 1, 0, z - 6); const aim = async (px, py, pz) => { for (let i = 0; i < 40; i++) { const e = game.camera.camera.position; game.camera.yaw = Math.atan2(px - e.x, pz - e.z); game.camera.pitch = -Math.atan2(py - e.y, Math.hypot(px - e.x, pz - e.z)); await D.advance(1 / 30); } };
    await aim(x + 1, 0, z - 3); out.both = b.problem; out.kind = b.target?.kind; const last = b.plan.pieces.find((q) => q.z === z + 3); if (!last) return out; b.erase(last); b.plan.remove(last); await aim(x + 1, 0, z - 3); out.one = b.problem; b.plan.add(last); b.raise(last); return out;
  }, spot);
  check(run, 'hold', 'A deck that others hang from cannot be taken down', hold.kind === 'bridge' && hold.both === null && /resting/.test(hold.one), JSON.stringify(hold));

  const ladder = await ev(async ([x, z]) => {
    const p = game.player, out = {}; out.list = [await put('ladder', x + 1, z + 8, 0, 0, [x + 1, 0, z + 5]), await put('ladder', x + 1, z + 8, 1, 0, [x + 1, 0, z + 5])]; await D.press('KeyB');
    p.place(x + 1.2, 0, z + 5.5, 0); game.camera.yaw = 0; D.key('keydown', 'KeyW'); let t = 0; while (t < 8 && !(p.y > 4.9 && p.z > z + 9)) { await D.advance(1 / 30); t += 1 / 30; if (p.y > 2 && p.y < 2.1) window.half = [p.z - z, p.x - x, p.climbing]; } out.half = window.half; out.up = t; D.key('keyup', 'KeyW'); await D.advance(0.2); out.top = p.y;
    return out;
  }, spot); await shot('ledge');
  const down = await ev(async ([x, z]) => {
    const p = game.player, out = {}; p.place(x + 1, 5, z + 9.2, Math.PI); game.camera.yaw = Math.PI; D.key('keydown', 'KeyW'); let t = 0, fall = 0; while (t < 8 && !(p.y < 0.05 && p.z < z + 6)) { const y = p.y; await D.advance(1 / 30); t += 1 / 30; fall = Math.max(fall, (y - p.y) * 30); } D.key('keyup', 'KeyW'); out.t = t; out.fall = fall; out.y = p.y;
    // Let go in the middle: hang on with no key held, then jump off.
    p.place(x + 1, 0, z + 5.5, 0); game.camera.yaw = 0; D.key('keydown', 'KeyW'); for (let i = 0; i < 90 && p.y < 2.5; i++) await D.advance(1 / 30); D.key('keyup', 'KeyW'); const y = p.y; await D.advance(1); out.hangs = Math.abs(p.y - y) < 0.1 && p.climbing; game.camera.yaw = 0.9; game.camera.pitch = 0.1; await D.advance(0.6); return out;
  }, spot); await shot('ladder');
  const jump = await ev(async () => { await D.press('Space'); await D.advance(1.5); return [game.player.y, game.player.climbing, game.player.grounded]; });
  check(run, 'ladder', 'Two ladders reach a ledge five metres up, and lead down again without a fall', all(ladder.list) && Math.abs(ladder.top - 5) < 0.2 && ladder.half?.[2] && Math.abs(down.y) < 0.1 && down.fall < 4 && down.hangs && jump[0] < 0.1 && !jump[1] && jump[2], JSON.stringify({ ...ladder, ...down, jump }));

  const ramp = await ev(async ([x, z]) => {
    const p = game.player, out = {}; out.list = [await put('ramp', x - 3, z - 5, 0, 0, [x - 3, 0, z - 8]), await put('bridge', x - 3, z - 3, 0, 0, [x - 3, 0.6, z - 5.2], 1), await put('ramp', x - 3, z - 1, 0, 0, [x - 3, 1.12, z - 3], 1), await put('fence', x - 2, z - 3, 0, 1, [x - 3.4, 1.12, z - 3], 1)]; await D.press('KeyB');
    p.place(x - 3, 0, z - 7.5, 0); game.camera.yaw = 0; D.key('keydown', 'KeyW'); for (let i = 0; i < 90 && p.z < z - 0.5; i++) await D.advance(1 / 30); D.key('keyup', 'KeyW'); await D.advance(0.2); out.y = p.y; out.z = p.z - z; return out;
  }, spot);
  check(run, 'ramp', 'Ramps rise, join bridges, and can carry a railing', all(ramp.list) && ramp.y > 1.6 && ramp.y < 2.2, JSON.stringify(ramp));
  await ev(async ([x, z]) => { game.player.place(x + 5.5, 0, z - 6.5, -0.6); game.camera.yaw = -0.75; game.camera.pitch = 0.22; await D.advance(1.5); await D.press('KeyB'); if (game.build.page !== 1) await D.press('KeyG'); await D.press('Digit1'); await D.advance(0.3); }, spot); await shot('across');

  // A real hillside at the edge of the village.
  const hill = await ev(async () => {
    await D.press('KeyB'); const c = game.world.collision, s = game.build.site, out = { list: [] };
    for (let a = 0; a < 6.28; a += 0.05) for (const r of [80, 82, 84]) { const x = Math.floor(Math.cos(a) * r / 2) * 2 + 1, z = Math.floor(Math.sin(a) * r / 2) * 2 + 1, area = { minX: x - 3, maxX: x + 3, minZ: z - 5, maxZ: z + 3, bottom: c.terrain(x, z) - 0.4, top: 6 }, hs = [-1, 1].flatMap((i) => [-1, 1].map((j) => c.terrain(x + i, z + j))), high = Math.max(...hs), base = Math.ceil((high - 0.25) / 0.5) * 0.5; if (high - Math.min(...hs) < 0.35 || base - Math.min(...hs) > 0.9 || base < 0.5 || s.reserved(area) || c.overlaps(area, (b) => b.enabled) || Math.abs(c.terrain(x, z - 4) - base) > 1.5) continue;
      out.at = [x, z, base, high - Math.min(...hs)]; const from = [x, c.terrain(x, z - 4), z - 4]; out.list.push(await put('floor', x, z, 0, 0, from, base)); if (out.list[0] !== 'ok') { out.list.length = 0; continue; } out.list.push(await put('wall', x, z + 1, 0, 0, [x, c.terrain(x, z - 3), z - 3], base)); if (out.list[1] !== 'ok') out.wall = out.list.pop(); game.player.place(x, base + 0.12, z); await D.advance(0.3); out.y = game.player.y - base; const w = Math.atan2(x, z), sx = x - Math.sin(w) * 4.5 + 1, sz = z - Math.cos(w) * 4.5; game.player.place(sx, c.terrain(sx, sz), sz, w); game.camera.yaw = w; game.camera.pitch = 0.25; await D.press('KeyB'); await D.advance(1.2); return out; }
    return out;
  }); await shot('hillside');
  check(run, 'hill', 'A floor stands level on a hillside', hill.list.length === 2 && all(hill.list) && Math.abs(hill.y - 0.12) < 0.02, JSON.stringify(hill));
  const kept = await ev(async () => { const b = game.build, was = JSON.stringify(b.plan.store()), ladders = game.world.collision.ladders.length; b.restore(); return { same: JSON.stringify(b.plan.store()) === was, ladders: game.world.collision.ladders.length === ladders && ladders === 2, bases: b.plan.pieces.filter((p) => p.base).length }; });
  check(run, 'kept', 'Heights and ladders are the same after loading', kept.same && kept.ladders && kept.bases >= 4, JSON.stringify(kept));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

async function building() {
  const run = 'building', profile = mkdtempSync(join(tmpdir(), 'souls-')); let g = await open(run, profile); const { ev, shot, page } = g;
  await ev(() => click('New Game')); await ev(() => click('Normal')); await ev(() => D.advance(1));
  await ev(builderHands);
  // Building belongs to Chapter Two, so Chapter One must offer neither heaps, nor trees to cut, nor the building bar.
  const none = await ev(async () => { const G = game.gathering, key = [...document.querySelectorAll('.keys span')].find((e) => e.innerText.includes('Build')), out = { heaps: G.piles.filter((p) => p.mesh.isEnabled(false)).length, key: !!key && getComputedStyle(key).display !== 'none' }; const t = game.world.vegetation.trees[0]; game.player.place(t.x + 1.4, 0, t.z, 0); out.offer = G.nearest(); game.player.place(0, 0, -30, 0); await D.press('KeyB'); out.bar = game.build.active; return out; });
  check(run, 'chapter one', 'Chapter One offers no gathering and no building', !none.heaps && !none.key && !none.offer && !none.bar, JSON.stringify(none));
  // The rest of this run uses the village as a flat, wooded building site.
  await ev(() => game.useAsBuildingSite());
  const gather = await ev(async () => {
    const G = game.gathering, inv = game.inventory, r = [], p = game.player, near = (list) => [...list].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), prompt = () => document.querySelector('.prompt.on')?.innerText ?? '';
    for (const m of ['timber', 'stone']) { const q = near(G.piles.filter((x) => x.material === m))[0]; r.push(await go(q.x, 0, q.z, 1.2)); await D.advance(0.1); r.push(prompt().includes(`Gather ${m}`) ? 'ok' : prompt()); await D.press('KeyE'); r.push(inv.count(m) === 5 && !q.mesh.isEnabled(false) ? 'ok' : `${m} ${inv.count(m)}`); }
    let t, w; for (t of near(game.world.vegetation.trees.filter((x) => Math.hypot(x.x, x.z) < 74)).slice(0, 6)) { w = await go(t.x, 0, t.z, 1.4); if (w === 'arrived') break; } await D.advance(0.6); r.push(w, prompt().includes('Cut the tree') ? 'ok' : prompt());
    for (let i = 0; i < 3; i++) { await D.press('KeyE'); await D.advance(0.6); } r.push(inv.count('timber') === 11 && !t.box.enabled ? 'ok' : `timber ${inv.count('timber')}`); window.felled = t.id; return r;
  });
  await shot('tree-falling'); await ev(() => D.advance(3));
  check(run, 'gather', 'Timber and stone can be gathered from heaps and trees', gather.every((r) => r === 'ok' || r === 'arrived'), gather.filter((r) => r !== 'ok' && r !== 'arrived').join('; '));

  // A clear piece of ground, 10 m by 12 m, somewhere in the village.
  const spot = await ev(() => { const c = game.world.collision, b = game.build; for (let r = 14; r < 64; r += 2) for (let a = 0; a < 6.28; a += 0.2) { const x = Math.round(Math.cos(a) * r / 2) * 2, z = Math.round(Math.sin(a) * r / 2) * 2, area = { minX: x - 6, maxX: x + 6, minZ: z - 7, maxZ: z + 7, bottom: 0, top: 6 }; if (!b.site.blocked(area) && !b.site.reserved(area)) return [x, z]; } return null; });
  const poor = await ev(async ([x, z]) => { game.inventory.remove('timber', 11); game.player.place(x, 0, z - 4, 0); await D.press('KeyB'); await D.press('Digit2'); await D.advance(0.3); await D.press('KeyE'); return [game.build.problem, game.build.plan.pieces.length, document.querySelector('.build-status').innerText]; }, spot); await shot('cannot-afford');
  check(run, 'cost', 'Nothing can be built without materials', /Needs 3 more timber/.test(poor[0]) && poor[1] === 0 && poor[2] === poor[0], poor[0]);
  const built = await ev(async ([x, z]) => {
    game.inventory.add('timber', 300); game.inventory.add('stone', 60); const out = [], s = [x + 1, 0, z - 5], do_ = async (...a) => out.push(await put(...a));
    // Four by four metres: floor, walls with a door in the south side, then upstairs and a roof.
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) await do_('floor', x + i, z + j, 0, 0, [x + i, 0, z + j - 4]);
    await do_('stone_wall', x - 1, z - 2, 0, 0, s); await do_('doorway', x + 1, z - 2, 0, 0, s);
    await do_('wall', x - 1, z + 2, 0, 0, [x - 1, 0.12, z - 1]); await do_('window', x + 1, z + 2, 0, 0, [x + 1, 0.12, z - 1]);
    await do_('wall', x + 2, z - 1, 0, 1, [x - 1, 0.12, z - 1]); await do_('window', x + 2, z + 1, 0, 1, [x - 1, 0.12, z + 1]);
    await do_('wall', x - 2, z - 1, 0, 3, [x + 1, 0.12, z - 1]); await do_('stone_wall', x - 2, z + 1, 0, 3, [x + 1, 0.12, z + 1]);
    for (const i of [-1, 1]) await do_('roof', x + i, z - 1, 1, 0, [x + i, 0, z - 5.5]);
    for (const i of [-1, 1]) await do_('roof', x + i, z + 1, 1, 2, [x + i, 0, z + 5.5]);
    await do_('campfire', x - 3, z - 5, 0, 0, [x, 0, z - 7]); await do_('fence', x - 5, z - 4, 0, 0, [x - 3, 0, z - 8]); await do_('stairs', x + 5, z - 3, 0, 0, [x + 5, 0, z - 6.5]);
    return out;
  }, spot);
  check(run, 'build', 'Every kind of piece can be placed by looking at the spot', all(built), bad(built) || `${built.length} pieces at ${spot}`);
  await ev(async ([x, z]) => { game.player.place(x + 6, 0, z - 9, 0); game.camera.yaw = -0.62; game.camera.pitch = 0.12; await D.advance(1.5); }, spot); await shot('building');
  await ev(async () => { await D.press('KeyB'); await D.advance(0.5); }); await shot('house');
  await ev(async ([x, z]) => { game.player.place(x - 7, 0, z + 6, 2.4); game.camera.yaw = 2.3; game.camera.pitch = 0.1; await D.advance(1.5); }, spot); await shot('house-back');
  const use = await ev(async ([x, z]) => {
    const p = game.player, out = {}; p.place(x + 1, 0, z - 6); out.inside = await D.walk(x + 1, 0.12, z + 1, 0.5); out.y = p.y; await D.advance(0.5); window.inside = true;
    // Run at the back wall from inside, and climb the stairs outside.
    game.camera.yaw = 0; D.key('keydown', 'KeyW'); await D.advance(2); D.key('keyup', 'KeyW'); out.held = p.z < z + 2 && p.z > z; return out;
  }, spot); await ev(async () => { game.camera.yaw = -2.4; await D.advance(1); }); await shot('inside');
  const climb = await ev(async ([x, z]) => { const p = game.player; p.place(x + 5, 0, z - 5); game.camera.yaw = 0; D.key('keydown', 'KeyW'); let top = 0; for (let i = 0; i < 60; i++) { await D.advance(1 / 30); top = Math.max(top, p.y); if (p.z > z - 0.3) break; } D.key('keyup', 'KeyW'); await D.advance(0.1); return top; }, spot); await shot('stairs');
  check(run, 'walk', 'Doors, walls, floors and stairs behave as they look', use.inside === 'arrived' && Math.abs(use.y - 0.12) < 0.03 && use.held && climb > 2.1, JSON.stringify({ ...use, climb }));

  const down = await ev(async ([x, z]) => {
    const b = game.build, p = game.player, out = {}, aim = async (px, py, pz) => { for (let i = 0; i < 40; i++) { const e = game.camera.camera.position; game.camera.yaw = Math.atan2(px - e.x, pz - e.z); game.camera.pitch = -Math.atan2(py - e.y, Math.hypot(px - e.x, pz - e.z)); await D.advance(1 / 30); } };
    // A wall on top of a wall, beside the house. The lower one must stay.
    out.tower = [await put('wall', x - 3, z + 2, 0, 0, [x - 3, 0, z - 2]), await put('wall', x - 3, z + 2, 1, 0, [x - 3, 0, z - 2])].join(); const n = b.plan.pieces.length;
    await D.press('Digit0'); await aim(x - 3, 1, z + 2); await D.press('KeyE'); out.held = b.problem; out.same = b.plan.pieces.length === n;
    const before = game.inventory.count('stone'); p.place(x, 0, z - 7); await aim(x - 3, 0.12, z - 5); const f = game.world.atmosphere.sources.length; out.kind = b.target?.kind; await D.press('KeyE'); out.gone = b.plan.pieces.length === n - 1; out.back = game.inventory.count('stone') - before; out.fire = f - game.world.atmosphere.sources.length; return out;
  }, spot); await shot('take-down');
  check(run, 'remove', 'Pieces can be taken down, but not from under others, and materials return', down.tower === 'ok,ok' && /resting/.test(down.held) && down.same && down.kind === 'campfire' && down.gone && down.back === 3 && down.fire === 1, JSON.stringify(down));

  // The real mouse, with and without the browser capturing it.
  const n0 = await ev(async ([x, z]) => { game.player.place(x - 2, 0, z - 7); game.camera.yaw = Math.PI; game.camera.pitch = 0.5; await D.press('Digit1'); await D.advance(1); return game.build.plan.pieces.length; }, spot);
  await page.mouse.move(640, 260); await page.mouse.down(); await page.mouse.up(); await ev(() => D.advance(0.1)); if (await ev(() => game.build.plan.pieces.length) === n0) { await page.mouse.down(); await page.mouse.up(); await ev(() => D.advance(0.1)); }
  const wheel = await ev(() => game.build.turn); await page.mouse.wheel(0, 120); await D_wait(page); const clicked = await ev(async (w) => { await D.advance(0.1); return { pieces: game.build.plan.pieces.length, turned: game.build.turn !== w, problem: game.build.problem }; }, wheel);
  check(run, 'mouse', 'The mouse places a piece with a click and turns it with the wheel', clicked.pieces === n0 + 1 && clicked.turned, JSON.stringify(clicked));

  const guard = await ev(async () => { const b = game.build, s = b.site, area = (x, z) => ({ minX: x - 1, maxX: x + 1, minZ: z - 0.1, maxZ: z + 0.1, bottom: 0, top: 2.5 }); return { hatch: s.blocked(area(-29, 2)), route: s.reserved(area(-11, 9.5)), house: s.blocked(area(12, -40)), road: s.reserved(area(0, -30)) || s.blocked(area(0, -30)) }; });
  check(run, 'story', 'The story paths and hidden stairs cannot be built over', guard.hatch && guard.route && !guard.road, JSON.stringify(guard));
  await ev(async () => { await D.press('KeyB'); await D.press('KeyM'); }); await shot('map'); await ev(() => D.press('KeyM'));
  const was = await ev(async () => { await D.advance(4); return { built: game.build.plan.store(), felled: window.felled, timber: game.inventory.count('timber'), saved: JSON.parse(localStorage.getItem('twin-souls.save.v1')).built.length }; });
  await g.context.close(); g = await open(run, profile);
  const now = await g.ev(async (id) => { await click('Continue'); await D.advance(0.5); const v = game.world.vegetation, heaps = game.gathering.piles.filter((p) => p.mesh.isEnabled(false)).length; await D.press('KeyB'); const quiet = !game.build.active && !heaps; game.useAsBuildingSite(); const out = { quiet, built: game.build.plan.store(), boxes: game.build.own.size, tree: v.isFelled(v.trees.find((t) => t.id === id)), timber: game.inventory.count('timber'), pile: game.gathering.piles.filter((p) => !p.mesh.isEnabled(false)).length }; return out; }, was.felled); await g.shot('loaded');
  check(run, 'save', 'Houses and materials in a Chapter One save survive, although nothing more can be built there', now.quiet && was.saved === was.built.length && JSON.stringify(now.built) === JSON.stringify(was.built) && now.boxes > 20 && now.tree && now.timber === was.timber && now.pile === 2, `${now.built.length} pieces, ${now.timber} timber`);
  const fresh = await g.ev(async () => { await D.press('Escape'); await click('Return to main menu'); await click('New Game'); await click('Start again'); await click('Normal'); await D.advance(0.5); const v = game.world.vegetation; return { pieces: game.build.plan.pieces.length, boxes: game.build.own.size, felled: v.trees.filter((t) => v.isFelled(t)).length, chunks: game.build.chunks.size }; });
  check(run, 'new', 'A new game starts with nothing built', Object.values(fresh).every((x) => x === 0), JSON.stringify(fresh));
  // A full village: the most pieces allowed, to see that building stays quick.
  const speed = await g.ev(async () => { const b = game.build, list = []; for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) list.push(['wall', i * 2 - 19, j * 2 - 60, 0, 0]); game.state.data.built = list; const t = performance.now(); b.restore(); const load = performance.now() - t; b.active = true; b.tool = 'wall'; const t2 = performance.now(); for (let i = 0; i < 50; i++) b.aim(); const aim = (performance.now() - t2) / 50, t3 = performance.now(); b.redrawAround(b.plan.pieces[200]); return { pieces: b.plan.pieces.length, load: Math.round(load), aim: +aim.toFixed(2), redraw: Math.round(performance.now() - t3) }; });
  check(run, 'speed', 'Building stays quick with 400 pieces', speed.pieces === 400 && speed.aim < 5 && speed.redraw < 60, JSON.stringify(speed) + ' ms');
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}
const D_wait = (page) => page.evaluate(() => D.real(60));

/** Chapter Two, first part: the pass, the bridge, the fight, the scout's ledge and the gate. Then its save, and Chapter One's. */
/** Time and weather: the clock, saving, shelter, and above all whether people can be seen on the darkest night. */
async function weather() {
  const run = 'weather', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot, page } = g;
  const still = await ev(async () => { const a = game.state.data.sky.hour; await D.advance(5); return game.state.data.sky.hour - a; });
  await ev(async () => { game.startNew(); await D.advance(0.5); });
  const clock = await ev(async () => { const w = game.world.atmosphere.weather, a = w.sky.hour; await D.advance(9); const moved = w.sky.hour - a; w.sky.hour = 3; w.sky.weather = 'rain'; w.sky.left = 500; w.settle(); game.save(); game.toMenu(); game.continueGame(); return { moved, hour: game.world.atmosphere.weather.sky.hour, weather: game.world.atmosphere.weather.sky.weather }; });
  check(run, 'clock', 'Time passes in the game, stops at the title screen, and is saved with the weather', still === 0 && clock.moved > 0.08 && clock.moved < 0.12 && Math.abs(clock.hour - 3) < 0.05 && clock.weather === 'rain', JSON.stringify({ still, clock }));

  // Take a picture with the patrol, facing towards Kael and away from him, and one without it. The pixels that differ are the patrol.
  await ev(() => { document.querySelectorAll('.hud,.menu').forEach((e) => { e.style.visibility = 'hidden'; }); document.body.classList.add('plain-view');
    window.scene16 = async (id, kael, at, sky) => { const w = game.world.atmosphere.weather, p = game.player; Object.assign(w.sky, { hour: 0.5, weather: sky, left: 999 }); w.settle(); const q = game.story.patrols.find((x) => x.def.id === id); q.calm = 999; q.actors.forEach((a, i) => { a.model.root.setEnabled(i === 0); });
      const yaw = Math.atan2(at[0] - kael[0], at[1] - kael[1]); window.box = () => { const v = game.camera.camera, m = game.scene.getTransformMatrix(), P = (y) => { const q = v.position.constructor.TransformCoordinates(new v.position.constructor(at[0], y, at[1]), m); return [(q.x + 1) / 2, (1 - q.y) / 2]; }; return [P(q.def.y), P(q.def.y + 2)]; }; window.pose = (mode) => { const a = q.actors[0]; a.place(at[0], q.def.y, at[1], mode === 'away' ? yaw : yaw + Math.PI); a.model.root.setEnabled(mode !== 'gone'); D.render(); };
      p.place(kael[0], 0, kael[1], yaw); game.camera.yaw = yaw + 0.12; game.camera.pitch = 0.08; game.camera.snap(); game.camera.update(0.01, p.x, p.y, p.z); for (let i = 0; i < 30; i++) game.world.update(0.1, p.x, p.y, p.z); for (const q of game.scene.postProcessRenderPipelineManager.supportedPipelines) if ('grainEnabled' in q) q.grainEnabled = false; await Promise.race([game.scene.whenReadyAsync(), D.real(8000)]); D.render(); return box(); };
    window.look = async (list, [foot, head]) => { const px = []; for (const b of list) { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob()), c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); px.push(c.getImageData(0, 0, i.width, i.height).data); }
      const lum = (d, i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, [gone, front, back] = px, W = 1280, H = 720, tall = (foot[1] - head[1]) * H; let n = 0, sum = 0, turned = 0, ground = 0, m = 0;
      for (let i = 0; i < gone.length; i += 4) { const x = (i / 4) % W, y = Math.floor(i / 4 / W); if (i > gone.length * 0.62) { ground += lum(gone, i); m++; } if (Math.abs(x - foot[0] * W) > tall * 0.5 || y < head[1] * H - tall * 0.1 || y > foot[1] * H + 4) continue; const d = Math.abs(gone[i] - front[i]) + Math.abs(gone[i + 1] - front[i + 1]) + Math.abs(gone[i + 2] - front[i + 2]); if (d > 24) { n++; sum += Math.abs(lum(gone, i) - lum(front, i)); } if (Math.abs(back[i] - front[i]) + Math.abs(back[i + 1] - front[i + 1]) + Math.abs(back[i + 2] - front[i + 2]) > 36) turned++;}
      return { tall: Math.round(tall), pixels: n, contrast: Math.round(sum / Math.max(1, n)), turned, ground: Math.round(ground / m) }; }; });
  const night = async (places) => { const seen = {}; for (const [id, kael, at] of places) for (const sky of ['clear', 'rain', 'mist']) {
    const where = await ev((a) => scene16(...a), [id, kael, at, sky]), pictures = [];
    for (const mode of ['gone', 'front', 'away']) { await ev((m) => pose(m), mode); pictures.push((await page.screenshot({ type: 'png' })).toString('base64')); if (mode === 'front') await shot(`${id}-${sky}`); }
    seen[`${id} ${sky}`] = await ev(([l, b]) => look(l, b), [pictures, where]);
  } return seen; };
  const seen = await night([['kings_patrol', [24, 12], [40, 12]], ['field_forsaken', [-28, 14], [-43.5, 18]], ['lone_soldier', [14, 48], [21, 62.4]]]);
  check(run, 'night', 'At the darkest hour a patrol 16 metres away can be seen, and so can which way it faces', Object.values(seen).every((s) => s.pixels > 500 && s.contrast >= 18 && s.turned > 400), JSON.stringify(seen));
  check(run, 'paths', 'The ground ahead stays readable on the darkest night', Object.values(seen).every((s) => s.ground >= 22), Object.entries(seen).map(([k, s]) => `${k} ${s.ground}`).join(', '));

  // Drawing cost of the weather itself.
  const cost = await ev(async () => { const w = game.world.atmosphere, count = (sky) => { Object.assign(w.weather.sky, { weather: sky, left: 999 }); w.weather.settle(); game.world.update(0.01, game.player.x, 0, game.player.z); D.render(); return game.scene.getActiveMeshes().length; }; return { clear: count('clear'), rain: count('rain') }; });
  check(run, 'cost', 'Rain adds one drawn object', cost.rain - cost.clear <= 1, JSON.stringify(cost));
  // The same look at the King's city, whose streets are narrower and have hardly a lamp left burning.
  await ev(async () => { game.startChapter(3, false); game.director.clear(); await D.advance(1); });
  const city = await night([['c_gate', [2000, -78], [2000, -62]], ['c_lantern', [1987, -48], [1971, -48]], ['c_square', [1993, 10], [2007, 18]]]);
  check(run, 'city', 'The same is true in the streets of Ostrey, and the ground there stays readable', Object.values(city).every((s) => s.pixels > 500 && s.contrast >= 18 && s.turned > 400 && s.ground >= 22), JSON.stringify(city));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

async function mountain() {
  const run = 'mountain', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g;
  // A finished Chapter One is put in its place, so that carrying Kael over can be tested as well.
  const old = await ev(() => { game.startNew(); Object.assign(game.state.data.flags, { chapter_complete: true, corin_saved: true, trial_light: true }); game.state.data.stats.level = 6; game.state.data.gold = 77; game.inventory.add('shepherd_cloak', 1); game.state.data.built = [['floor', 1, 1, 0, 0]]; game.save(); game.toMenu(); return localStorage.getItem('twin-souls.save.v1'); });
  const menu = await ev(async () => { const r = [await chapter('Two')]; r.push([...document.querySelectorAll('.menu.on button')].map((b) => b.innerText).join(' / ')); return r; }); await shot('menu');
  const start = await ev(async () => { const r = [await click('Start with a ready-made Kael'), await click('Normal')]; await D.advance(1); return { r, mode: game.state.mode, chapter: game.chapter, level: game.stats.level, skills: game.state.data.skills.length, x: game.player.x }; }); await shot('start');
  check(run, 'start', 'Chapter Two starts from the menu with a ready-made Kael', menu[0] === 'ok' && all(start.r) && start.mode === 'explore' && start.chapter === 2 && start.level === 4 && start.skills === 4 && start.x > 900, JSON.stringify({ menu, start }));

  await ev(builderHands);
  const edge = await ev(async () => { const r = [await act('milestone'), await go(1001, 50, -1, 1)]; await D.advance(0.3); return { r, flag: game.state.has('m_ravine'), objective: document.querySelector('.hud').innerText.match(/The bridge is down[^\n]*/)?.[0] }; }); await shot('ravine');
  check(run, 'road', 'Kael walks up the pass to the ravine', edge.r[0] === 'ok' && edge.r[1] === 'arrived' && edge.flag && /Gather 12 timber/.test(edge.objective), JSON.stringify(edge));
  const gap = await ev(async () => {
    const p = game.player, out = { before: game.stats.health }; const leap = async (dash) => { p.place(1001, 50, -3, 0); game.camera.yaw = 0; D.key('keydown', 'KeyW'); D.key('keydown', 'ShiftLeft'); for (let i = 0, up = false; i < 240; i++) { await D.advance(1 / 60, 1 / 60); if (p.grounded && p.z > 1.2 && !up) { up = true; D.key('keydown', 'Space'); } if (dash && !p.grounded && p.z > 3) D.tap('KeyQ'); if (p.z > 10 || (i > 60 && p.grounded && p.z < 0)) break; } for (const k of ['KeyW', 'ShiftLeft', 'Space']) D.key('keyup', k); await D.advance(0.5); return [p.z, p.y, game.stats.health]; };
    out.jump = await leap(false); out.dash = await leap(true); out.crossed = game.state.has('m_crossed'); return out;
  });
  check(run, 'gap', 'The ravine cannot be jumped or dashed, and a fall puts Kael back on his own side', !gap.crossed && gap.jump[0] < 2 && gap.dash[0] < 2 && gap.jump[1] > 49.5 && gap.before - gap.jump[2] <= 8 && gap.jump[2] - gap.dash[2] <= 8, JSON.stringify(gap));

  const timber = await ev(async () => {
    const r = [], p = game.player; for (let n = 0; n < 7 && game.inventory.count('timber') < 20; n++) { const q = game.gathering.piles.filter((x) => x.material === 'timber' && x.x > 900 && x.z < 2 && x.mesh.isEnabled(false)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; const w = await go(q.x, q.y, q.z, 1.2); await D.advance(0.7); await D.press('KeyE'); r.push(w); } await D.advance(0.3); return { r, n: game.inventory.count('timber'), told: /build a bridge across it \(B\)/.test(document.querySelector('.hud').innerText) && game.state.has('m_timber') }; 
  });
  const bridge = await ev(async () => { const p = game.player, list = [], first = [game.build.page, game.build.tool]; for (let i = 0; i < 4; i++) list.push(await put('bridge', 1001, 3 + i * 2, 0, 0, [1001, i ? 50.12 : 50, 0.4 + (i ? i * 2 - 0.4 : 0)], 50)); await D.press('KeyB'); const drawn = game.scene.meshes.some((m) => m.name.startsWith('built:') && m.isEnabled() && m.getAbsolutePosition && m.getBoundingInfo().boundingBox.centerWorld.x > 900); p.place(1001, 50, -4, 0); game.camera.yaw = 0.35; game.camera.pitch = 0.3; await D.advance(1); return { list, first, drawn, left: game.inventory.count('timber') }; }); await shot('bridge');
  const over = await ev(async () => { const w = await go(1001, 50, 14, 0.8); await D.advance(0.2); return { w, flag: game.state.has('m_crossed'), y: game.player.y }; });
  check(run, 'bridge', 'Timber from the pass builds a bridge that carries Kael over, with advice on the way', timber.n >= 20 && timber.told && await ev(() => ['taught_open', 'taught_piece'].every((f) => game.state.has(f))) && all(bridge.list) && bridge.drawn && bridge.first[0] === 1 && over.w === 'arrived' && over.flag, JSON.stringify({ timber, bridge, over }));

  const fight = await ev(async () => { const p = game.player; for (let i = 0; i < 30 && game.state.mode === 'explore'; i++) { const a = game.story.patrols.find((q) => q.def.id === 'pass_nameless').actors[0]; await D.walk(a.x, a.y, a.z, 1.2); } const out = { mode: game.state.mode }; for (let i = 0; i < 60 && !document.querySelector('.combat.on button, .combat button'); i++) await D.advance(0.1); await D.advance(1.5); out.at = D.pos(); out.enemies = game.stage.current?.enemies.map((e) => e.name); return out; }); await shot('fight');
  const won = await ev(async () => { const r = await settle('plain'); await D.advance(0.5); return { r, beat: game.state.has('beat_pass_nameless'), health: game.stats.health, mode: game.state.mode }; });
  check(run, 'fight', 'The two nameless dead fight in the open, and can be beaten', fight.mode === 'combat' && won.beat && won.mode === 'explore', JSON.stringify({ fight, won }));

  const ledge = await ev(async () => {
    const p = game.player, out = {}; game.inventory.add('timber', Math.max(0, 4 - game.inventory.count('timber'))); out.broken = await act('scout_ladder'); out.hint = document.querySelector('.thought').textContent; out.list = [await put('ladder', 988, 31, 0, 3, [991, 50, 31], 50), await put('ladder', 988, 31, 1, 3, [991, 50, 31], 50)]; await D.press('KeyB');
    p.place(990.5, 50, 31, -Math.PI / 2); game.camera.yaw = -Math.PI / 2; D.key('keydown', 'KeyW'); for (let i = 0; i < 260 && !(p.y > 54.9 && p.x < 987); i++) await D.advance(1 / 30); D.key('keyup', 'KeyW'); await D.advance(0.3); out.y = p.y; return out;
  }); await shot('ledge');
  const cloak = await ev(async () => { const r = await act('scout_camp'); await D.advance(0.3); const i = game.inventory, out = { r, has: i.has('white_cloak') && i.has('scout_report'), before: game.stats.maxHealth }; out.gone = !game.world.mountain.cloak.isEnabled(); i.equip('white_cloak'); await D.advance(0.2); out.after = game.stats.maxHealth; game.player.place(985, 55, 31, -2.2); game.camera.yaw = 0.9; game.camera.pitch = 0.25; await D.advance(0.8); return out; }); await shot('white-cloak');
  const sheer = await ev(async () => { const c = game.world.collision, p = game.player, out = []; const jump = async (x, z, yaw) => { p.place(x, 50, z, yaw); game.camera.yaw = yaw; D.key('keydown', 'KeyW'); let top = 0; for (let i = 0; i < 90; i++) { if (i % 15 === 0) D.tap('Space', ' '); await D.advance(1 / 30); if (p.grounded) top = Math.max(top, p.y); } D.key('keyup', 'KeyW'); out.push(Math.round(top * 10) / 10); }; for (const z of [25, 26.5, 28, 36, 37.5, 39]) await jump(990, z, -Math.PI / 2); p.place(985, 55, 31, -2.2); return out; });
  check(run, 'sheer', 'The rock beside the ledge cannot be climbed by jumping, and does not pretend otherwise', sheer.every((y) => y < 53), JSON.stringify(sheer));
  check(run, 'ledge', 'The broken ladder says what is needed. Two ladders reach the scout, and his white cloak can be worn', ledge.broken === 'ok' && /two ladders/.test(ledge.hint) && all(ledge.list) && Math.abs(ledge.y - 55) < 0.3 && cloak.r === 'ok' && cloak.has && cloak.gone && cloak.after > cloak.before, JSON.stringify({ ledge, cloak }));

  const gate = await ev(async () => { game.player.place(996, 50, 38, 0); const w = await D.walk(1001, 54, 58, 0.8); const out = { w, mode: game.state.mode }; await D.advance(1); return out; }); await shot('kerrow');
  const talk = await ev(async () => { await D.talk(['Ninth', 'Why?', 'Here', "scout's report", 'would not speak', 'What are the lights', 'May I come in']); await D.advance(0.3); const f = game.state.data.flags; return { named: f.m_named, told: f.roll_told, wick: f.scout_named, in: f.m_admitted, mode: game.state.mode }; });
  if (!talk.in) talk.again = await ev(async () => { const r = await meet('kerrow', ['May I come in']); return [r, game.state.has('m_admitted')]; });
  await ev(async () => { game.camera.yaw = 0; game.camera.pitch = 0.05; await D.advance(2); }); await shot('gate-opens');
  check(run, 'kerrow', 'Sergeant Kerrow takes his name, hears of her scout, and opens the gate', gate.mode === 'dialogue' && talk.named === 'ninth' && talk.told && talk.wick && await ev(() => game.state.has('m_admitted')), JSON.stringify({ gate, talk }));

  const boots = await ev(async () => { await D.advance(4); return act('boot_mat'); });
  const end = await ev(async () => { const w = await D.walk(1001, 54, 74, 0.8); if (game.state.mode === 'dialogue') await D.talk(); await D.advance(4); return { w, arrived: game.state.has('m_arrived'), ward: await go(1001, 54, 92, 0.8), quest: document.querySelector('.objective').innerText }; }); await shot('ward');
  check(run, 'yard', 'The gate opens, and the inner door after it', boots === 'ok' && end.arrived && end.ward === 'arrived' && /Quartermaster/.test(end.quest), JSON.stringify({ boots, end }));
  await ev(() => D.press('KeyM')); await shot('map'); await ev(() => D.press('KeyM')); await ev(() => D.press('KeyI')); await shot('inventory'); await ev(() => D.press('KeyI'));

  const saved2 = await ev(async () => { game.save(); return { gold: game.state.data.gold, built: game.state.data.built.length, one: localStorage.getItem('twin-souls.save.v1') }; });
  await g.page.reload(); await g.page.waitForFunction(() => window.game?.engine, null, { timeout: 90000, polling: 250 }); await g.page.addScriptTag({ path: join(root, 'tests/e2e/driver.js') });
  const again = await ev(async () => { const b = [...document.querySelectorAll('.menu.on button')].find((x) => x.innerText.includes('Continue Chapter Two')); b?.click(); await D.advance(0.5); const s = game.state; return { mode: s.mode, chapter: game.chapter, gold: s.data.gold, built: game.build.plan.pieces.length, cloak: s.data.equipment.cloak, gate: s.has('m_admitted'), x: game.player.x, stick: game.world.mountain.cloak.isEnabled() }; });
  check(run, 'save', 'Chapter Two is kept after closing the page, and Chapter One\'s save is untouched', saved2.one === old && again.mode === 'explore' && again.chapter === 2 && again.gold === saved2.gold && again.built === saved2.built && again.built === 6 && again.cloak === 'white_cloak' && again.gate && again.x > 900 && !again.stick, JSON.stringify({ same: saved2.one === old, built: saved2.built, ...again }));
  const own = await ev(async () => { game.startChapter(2, true); await D.advance(0.5); const d = game.state.data, out = { level: d.stats.level, gold: d.gold, brooch: game.inventory.has('shepherd_cloak'), corin: d.flags.corin_fate, built: d.built.length }; out.one = localStorage.getItem('twin-souls.save.v1'); game.continueGame(1); await D.advance(0.5); out.back = [game.chapter, game.player.x < 500, game.world.surface.isEnabled(), game.world.mountain.root.isEnabled(), game.build.plan.pieces.length]; return out; });
  check(run, 'own', 'A finished Kael can be brought along with his level, things and gold', own.level === 6 && own.gold === 77 && own.brooch && own.corin === 'saved' && own.built === 0 && own.one === old && own.back[0] === 1 && own.back[1] && own.back[2] && !own.back[3], JSON.stringify({ ...own, one: own.one === old }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** Everything about avoiding a fight, played with the real keys. */
async function quiet() {
  const run = 'quiet', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g;
  await ev(() => click('New Game')); await ev(() => click('Normal')); await ev(() => D.advance(1));
  await ev(() => {
    window.patrol = (id) => game.story.patrols.find((q) => q.def.id === id);
    window.sign = () => (document.querySelector('.watch.on')?.innerText ?? '');
    /** Puts a patrol somewhere open, facing a given way, and keeps it on the spot. */
    window.post = (id, x, z, yaw) => { const q = patrol(id); q.alert = false; q.suspicion = 0; q.calm = 0; q.slip = null; q.next = 0; q.def = { ...q.def, speed: 0 }; q.actors.forEach((a, i) => a.place(x + i * 1.1, q.def.y, z, yaw)); q.def.route = [[x, z], [x, z]]; for (const a of q.actors) a.walk = ((walk) => function (tx, tz, speed, ...rest) { return speed ? walk.call(this, tx, tz, speed, ...rest) : 0; })(a.walk); return q; };
    /** Holds W and steers through points, sneaking or not, until something happens. */
    window.creep = async (points) => { const p = game.player; let most = 0, low = true; D.key('keydown', 'KeyW'); for (const [x, z] of points) for (let i = 0; i < 900 && Math.hypot(x - p.x, z - p.z) > 0.4; i++) { game.camera.yaw = Math.atan2(x - p.x, z - p.z); await D.advance(1 / 30); most = Math.max(most, game.story.watch.suspicion); low &&= p.sneaking; if (game.state.mode !== 'explore') { D.key('keyup', 'KeyW'); return { mode: game.state.mode, most, low, at: D.pos(), by: game.story.patrols.filter((q) => q.alert).map((q) => [q.def.id, ...q.actors.map((a) => [a.x, a.y, a.z, a.yaw].map((n) => +n.toFixed(1)))]) }; } } D.key('keyup', 'KeyW'); return { mode: 'explore', most, low, sign: sign() }; };
    window.xp = () => { const s = game.state.data.stats; let n = s.xp; for (let l = 1; l < s.level; l++) n += 60 + (l - 1) * 50; return n; };
  });

  const crouch = await ev(async () => { const p = game.player, out = {}, tall = () => { const head = game.kael.root.getDescendants(false, (n) => n.name === 'head')[0]; head.computeWorldMatrix(true); return head.getAbsolutePosition().y - p.y; }; await D.advance(0.5); out.tall = tall(); await D.press('KeyC'); await D.advance(1); out.low = tall(); if (window.crouchShot) return out; out.sign = sign(); let z = p.z; D.key('keydown', 'KeyW'); await D.advance(0.4); z = p.z; await D.advance(1); out.speed = p.z - z; D.key('keydown', 'ShiftLeft'); await D.advance(0.3); out.stoodToRun = !p.sneaking; D.key('keyup', 'ShiftLeft'); D.key('keyup', 'KeyW'); await D.press('KeyC'); await D.press('Space'); out.stoodToJump = !p.sneaking; await D.advance(1); return out; });
  check(run, 'crouch', 'C crouches, moves slowly, and running or jumping stands Kael up again', crouch.low < crouch.tall - 0.15 && crouch.speed > 1.4 && crouch.speed < 2.1 && crouch.stoodToRun && crouch.stoodToJump && /Sneaking|Hidden/.test(crouch.sign), JSON.stringify(crouch));

  await ev(async () => { await D.press('KeyC'); D.key('keydown', 'KeyW'); await D.advance(0.7); D.key('keyup', 'KeyW'); game.kael.speed = 1.9; game.camera.yaw += 1.57; await D.advance(0.03); }); await shot('crouch'); await ev(() => D.press('KeyC'));

  // The bottom field: open ground, two of the dead.
  const past = await ev(async () => { const p = game.player; post('field_forsaken', -42, 16, 0); p.place(-39, 0, 4, 0); await D.press('KeyC'); const before = xp(); const r = await creep([[-38.6, 10], [-38, 14]]); window.half = true; return { ...r, before }; }); await shot('sneaking');
  const beyond = await ev(async () => { const r = await creep([[-35, 18], [-34, 28]]); return { ...r, after: xp(), paid: game.state.has('paid_field_forsaken'), still: !!patrol('field_forsaken') }; });
  check(run, 'past', 'Sneaking past a patrol earns the experience of the fight, and leaves them where they are', past.mode === 'explore' && beyond.mode === 'explore' && beyond.low && beyond.after - past.before === 36 && beyond.still, JSON.stringify({ past, beyond }));
  const back = await ev(async () => { const p = game.player; post('lone_soldier', 14, 62, 0); p.place(14, 0, 50, 0); p.sneaking = true; const before = xp(); await creep([[14, 55]]); const r = await creep([[14, 48]]); return { ...r, gained: xp() - before }; });
  check(run, 'back', 'Creeping up and turning back earns nothing', back.mode === 'explore' && back.gained === 0, JSON.stringify(back));
  const seen = await ev(async () => { const p = game.player, out = {}; post('lone_soldier', 14, 62, Math.PI); p.place(14, 0, 53, 0); p.sneaking = true; D.key('keydown', 'KeyW'); game.camera.yaw = 0; for (let i = 0; i < 400 && !(game.story.watch.suspicion > 0.4); i++) await D.advance(1 / 30); D.key('keyup', 'KeyW'); out.warned = sign(); D.key('keydown', 'KeyS'); await D.advance(1.6); D.key('keyup', 'KeyS'); await D.advance(3); out.escaped = game.state.mode === 'explore' && !patrol('lone_soldier').alert; out.after = sign(); return out; });
  check(run, 'warning', 'Kael is warned before he is seen, with time to back away', /noticed something/.test(seen.warned) && seen.escaped && /Hidden/.test(seen.after), JSON.stringify(seen));

  const dark = await ev(async () => { const p = game.player, w = game.world.atmosphere.weather, sky = { ...w.sky }, out = {}; for (const [name, hour, kind] of [['noon', 12, 'clear'], ['midnight', 0.5, 'rain'], ['mist', 0.5, 'mist']]) { Object.assign(w.sky, { hour, weather: kind, left: 999 }); w.settle(); post('lone_soldier', 14, 62, Math.PI); p.place(14, 0, 57, 0); p.sneaking = true; await D.advance(0.5); out[name] = Math.round(game.story.watch.suspicion * 1000) / 1000; } Object.assign(w.sky, sky); w.settle(); post('lone_soldier', 14, 62, Math.PI); p.place(14, 0, 50, 0); await D.advance(0.2); return out; });
  check(run, 'dark', 'Night, rain and mist make Kael no harder to notice', dark.noon > 0.1 && dark.noon < 1 && dark.midnight === dark.noon && dark.mist === dark.noon, JSON.stringify(dark));

  // On foot he is seen as before, and now they speak first.
  const talk = await ev(async () => { const p = game.player, before = xp(); p.sneaking = false; for (let i = 0; i < 400 && game.state.mode === 'explore'; i++) { const a = patrol('lone_soldier').actors[0]; game.camera.yaw = Math.atan2(a.x - p.x, a.z - p.z); D.key('keydown', 'KeyW'); await D.advance(1 / 30); } D.key('keyup', 'KeyW'); await D.advance(0.5); return { mode: game.state.mode, before }; }); await shot('parley');
  const rest = await ev(async () => { await D.talk(['stand easy']); await D.advance(2); return { mode: game.state.mode, xp: xp(), gone: !patrol('lone_soldier'), flag: game.state.has('soldier_mercy') }; }); await shot('at-rest');
  check(run, 'talk', 'The dead soldier can be dismissed instead of fought, for the same experience', talk.mode === 'dialogue' && rest.mode === 'explore' && rest.xp - talk.before === 26 && rest.gone && rest.flag, JSON.stringify({ talk, rest }));
  const wrong = await ev(async () => { const p = game.player, before = xp(); p.place(-42, 0, 11, 0); post('field_forsaken', -42, 15, 0); await D.advance(0.2); for (let i = 0; i < 200 && game.state.mode === 'explore'; i++) await D.advance(1 / 30); await D.talk(['you will burn']); const fighting = game.state.mode; await settle('plain'); return { fighting, won: game.state.has('beat_field_forsaken'), gained: xp() - before }; });
  check(run, 'wrong', 'The wrong words start the fight, and a patrol already passed gives no experience twice', wrong.fighting === 'combat' && wrong.won && wrong.gained === 0, JSON.stringify(wrong));

  // People hear about it.
  const heard = await ev(async () => {
    const out = {}; game.state.set('maren_met'); game.state.set('maren_fed'); game.state.data.gold = 100; game.story.patrols.forEach((q) => { q.calm = 1e6; }); const known = () => ['mercy', 'fear', 'deceit'].find((m) => game.consequences.allowed([{ known: m }])) ?? null; out.one = known();
    const visit = async (answers) => { D.log.length = 0; const potions = game.inventory.count('potion'), gold = game.state.data.gold, r = await meet('maren', answers); return { r, text: D.log.join(' / '), potions: game.inventory.count('potion') - potions, gold: game.state.data.gold - gold }; };
    game.state.set('brannoc_helped'); out.two = known(); out.kind = await visit(['buy a potion']);
    for (const f of ['brannoc_helped', 'soldier_mercy', 'maren_heard']) delete game.state.data.flags[f]; game.state.set('soldier_deceit'); game.state.set('kings_deceit'); game.state.set('patrol_dismissed'); await D.advance(0.2); out.three = known(); out.liar = await visit(['buy a potion']); return out;
  });
  check(run, 'heard', 'Maren greets a merciful Kael and a lying one differently, and charges them differently', heard.one === null && heard.two === 'mercy' && heard.three === 'deceit' && heard.kind.r === 'ok' && heard.liar.r === 'ok' && heard.kind.potions === 2 && heard.kind.gold === -8 && heard.liar.potions === 1 && heard.liar.gold === -20, JSON.stringify(heard));

  // The ambush that Niall shaped still springs, on tiptoe or not.
  const ambush = await ev(async () => { const p = game.player; p.place(-29, -7, 30, 0); await D.advance(0.3); p.sneaking = true; const r = await creep([[-29, 36], [-29, 42]]); const lines = D.log.length; await D.advance(0.5); return { mode: r.mode, spoke: D.log.length > lines, at: D.pos() }; }); await shot('ambush');
  check(run, 'ambush', 'The tunnel ambush still springs well inside the room, and is not talked away', ambush.mode !== 'explore' && !ambush.spoke && ambush.at[2] > 38.5, JSON.stringify(ambush));
  await ev(() => settle('plain'));

  // Chapter Two.
  const pass = await ev(async () => { const p = game.player; game.startChapter(2, false); await D.advance(0.5); post('pass_nameless', 1001, 28, 0); p.place(1008, 50, 17, 0); await D.advance(0.2); await D.press('KeyC'); const before = xp(), r = await creep([[1007, 24], [1007, 30], [1004, 40]]); return { ...r, gained: xp() - before }; }); await shot('pass');
  const silent = await ev(async () => { const p = game.player; p.sneaking = false; p.place(1001, 50, 34, Math.PI); const before = xp(), lines = D.log.length; for (let i = 0; i < 400 && game.state.mode !== 'combat'; i++) await D.advance(1 / 30); const mode = game.state.mode; await settle('plain'); return { mode, spoke: D.log.length > lines, gained: xp() - before, won: game.state.has('beat_pass_nameless') }; });
  check(run, 'pass', 'The nameless dead of the pass can be sneaked past, but not talked to', pass.mode === 'explore' && pass.gained === 66 && silent.mode === 'combat' && !silent.spoke && silent.won && silent.gained === 0, JSON.stringify({ pass, silent }));
  const road = await ev(async () => { const p = game.player, q = post('road_soldiers', 1001, -52, Math.PI), before = xp(); p.place(q.actors[0].x, game.world.collision.terrain(q.actors[0].x, -60), -60, 0); for (let i = 0; i < 300 && game.state.mode === 'explore'; i++) await D.advance(1 / 30); await D.advance(0.6); return { mode: game.state.mode, before }; }); await shot('road');
  const down = await ev(async () => { await D.talk(['Who gave you', 'carried out']); await D.advance(1.5); return { mode: game.state.mode, gained: xp(), mercy: game.state.has('road_mercy'), gone: !patrol('road_soldiers') }; }); await shot('stood-down');
  check(run, 'road', 'The two soldiers on the mountain road can be told that their order is carried out', road.mode === 'dialogue' && down.mode === 'explore' && down.gained - road.before === 52 && down.mercy && down.gone, JSON.stringify({ road, down }));
  // For a person to look at: the dead of the open field, 16 metres away on a snowy night.
  await ev(async () => { const p = game.player, w = game.world.atmosphere.weather; Object.assign(w.sky, { hour: 0.5, weather: 'snow', left: 999 }); w.settle(); post('field_nameless', 1009, 46, 0); p.place(1004, 50, 31, 0.32); p.sneaking = true; game.camera.yaw = 0.32; game.camera.pitch = 0.1; await D.advance(1); }); await shot('snowy-night');
  const shield = await ev(async () => { const q = post('field_nameless', 1005.2, 35, 2.2); q.calm = 999; game.world.sync(true); await D.advance(0.5); const worn = game.scene.materials.filter((m) => m.pluginManager?.getPlugin('Weather')), meshes = [game.kael, ...game.story.patrols.flatMap((x) => x.actors.map((a) => a.model)), ...game.story.people.map((x) => x.actor.model)].flatMap((m) => m.root.getChildMeshes()); return { outdoors: worn.length, meshes: meshes.length, snowy: meshes.filter((m) => worn.includes(m.material)).map((m) => m.name) }; }); await shot('snowy-shield');
  check(run, 'snow', 'Snow settles on the ground and the ruins, but not on what people wear or carry', shield.outdoors > 0 && shield.meshes > 20 && shield.snowy.length === 0, JSON.stringify(shield));
  const vault = await ev(async () => { const p = game.player, out = { closed: game.consequences.allowed(game.story.interactions.find((i) => i.id === 'west_watch').if) }; post('vault_niches', 1099, 48, Math.PI / 2); p.place(1097, -14, 38.5, 0); game.world.sync(true); await D.advance(0.3); p.sneaking = true; const before = xp(); Object.assign(out, await creep([[1096.4, 41], [1094, 47], [1094, 54], [1100, 57], [1100, 62]])); out.gained = xp() - before; out.open = game.consequences.allowed(game.story.interactions.find((i) => i.id === 'west_watch').if); return out; }); await shot('vault');
  check(run, 'vault', 'The dead among the niches can be sneaked past, and the men they guard can then be called back', vault.mode === 'explore' && vault.gained > 0 && !vault.closed && vault.open, JSON.stringify(vault));
  const pell = await ev(async () => { delete game.state.data.flags.road_mercy; const out = {}; for (const [name, flags] of Object.entries({ usual: [], kind: ['soldier_mercy', 'field_mercy'], wary: ['soldier_deceit', 'field_deceit'] })) { for (const f of ['soldier_mercy', 'field_mercy', 'soldier_deceit', 'field_deceit']) delete game.state.data.flags[f]; for (const f of flags) game.state.set(f); game.state.set('m_pell_met'); game.state.data.gold = 50; const t = game.playScene(() => game.dialogue.run('pell')); await D.talk(['what you sell', 'Healing Potion', 'That is all', 'Nothing today']); await t; out[name] = 50 - game.state.data.gold; } return out; });
  check(run, 'prices', 'Pell charges less for a merciful name, and more for a liar\'s', pell.usual === 14 && pell.kind === 11 && pell.wary === 18, JSON.stringify(pell));
  const kept = await ev(async () => { game.save(); game.continueGame(2); await D.advance(0.3); return !patrol('pass_nameless') && game.consequences.deeds.deceit === 2; });
  check(run, 'kept', 'What was settled stays settled after loading', kept);
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** Cairnhold itself: its people, their stories, the climbs, the gear, and the roll. It begins in the yard, with the ravine already crossed. */
async function fortress() {
  const run = 'fortress', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g;
  await ev(async () => { game.startChapter(2, false); for (const f of ['m_ravine', 'm_timber', 'm_crossed', 'm_challenged', 'm_named', 'm_admitted', 'm_arrived', 'seen_m_yard', 'taught_open', 'taught_piece']) game.state.set(f); game.player.place(1001, 54, 75, 0); game.world.sync(true); game.inventory.addGold(40); await D.advance(1); }); await ev(builderHands);
  const pell = await ev(async () => { const r = [await go(1001, 54, 93, 0.8)], gold = game.inventory.gold, wood = game.inventory.count('timber'); r.push(await go(1012.8, 54, 91.5, 0.3)); await D.advance(0.3); await D.press('KeyE'); await D.talk(['go up and look', 'what you sell', 'Five timber', 'That is all', 'people talk', 'the General', 'keep my money', 'counting', 'Nothing today']); await D.advance(0.3); const f = game.state.data.flags; return { r, met: f.m_pell_met, asked: f.pell_asked, rumour: f.rumour_high, spent: gold - game.inventory.gold, wood: game.inventory.count('timber') - wood }; }); await shot('pell');
  check(run, 'trade', 'Quartermaster Pell gives the errand, and sells timber and a rumour for gold', pell.met && pell.asked && pell.rumour && pell.spent === 18 && pell.wood === 5, JSON.stringify(pell));
  const poor = await ev(async () => { const gold = game.state.data.gold; game.state.data.gold = 3; const ok = game.consequences.allowed([{ gold: 4 }]); game.state.data.gold = gold; return ok; });
  check(run, 'purse', 'Nothing can be bought without the gold for it', poor === false);

  const letter = await ev(async () => { const r = [await act('ansel_letter'), await meet('ansel', ['Have you family', 'Take out his letter', 'Break the seal', 'Not now'])]; await D.advance(0.3); return { r, end: game.state.data.flags.ansel_settled, gone: !game.inventory.has('ansel_letter') }; });
  check(run, 'letter', 'Ansel gets his letter, and the choice is remembered', all(letter.r) && letter.end === 'read' && letter.gone && await ev(() => game.state.data.decisions.some((d) => d.id === 'ansel_letter')), JSON.stringify(letter));

  await ev(async () => { game.inventory.add('timber', 80); await D.advance(0.1); });
  const loft = await ev(async () => {
    const out = {}; out.list = [await put('ladder', 1014, 119, 0, 1, [1011, 54, 119], 54)]; await D.press('KeyB'); out.up = await climb(1012.2, 54, 119, Math.PI / 2, (p) => p.y > 56.4 && p.x > 1015); out.page = await act('ledger_page'); game.player.place(1009, 54, 119, 0); await D.advance(0.3);
    out.pell = await (async () => { await go(1012.8, 54, 91.5, 0.3); await D.advance(0.3); await D.press('KeyE'); await D.talk(['page from his ledger', 'Give him the page', 'Nothing today']); await D.advance(0.3); return game.state.data.flags.pell_settled; })(); return out;
  });
  check(run, 'page', 'One ladder reaches the loft of the granary, and Pell can be shown the page', all(loft.list) && loft.up && loft.page === 'ok' && loft.pell === 'shown', JSON.stringify(loft));

  const wall = await ev(async () => { const r = [await go(981.5, 54, 88.5, 0.6), await go(981.5, 59, 101.5, 0.6), await go(978, 59, 104, 0.6)], stand = await act('mail_stand'); game.inventory.equip('garrison_mail'); await D.advance(0.3); return { r, stand, armour: game.stats.armour, model: game.kael.look.model }; }); await shot('west-wall');
  check(run, 'mail', 'The stair leads up to the west wall, where the garrison mail stands. Kael can be seen wearing it', wall.r.every((x) => x === 'arrived') && wall.stand === 'ok' && wall.model === 'kaelMail', JSON.stringify(wall));
  const fight = await ev(async () => { const w = await D.walk(980, 59, 128, 0.8), out = { w, mode: game.state.mode }; for (let i = 0; i < 60 && !document.querySelector('.combat button'); i++) await D.advance(0.1); await D.advance(1.5); out.at = D.pos(); return out; }); await shot('bastion');
  const won = await ev(async () => { const r = await settle('plain'); await D.advance(0.5); const stair = await act('broken_stair'); return { r, stair, found: game.state.has('m_watch_found'), health: game.stats.health }; });
  check(run, 'bastion', 'Two nameless dead are waiting on the bastion, well out in the open, and the watch is gone', fight.mode === 'combat' && fight.at[2] > 124 && won.found && won.stair === 'ok', JSON.stringify({ fight, won }));

  const twins = await ev(async () => {
    const out = {}; out.list = [await put('ladder', 988, 131, 0, 1, [985, 59, 131], 59), await put('ladder', 988, 131, 1, 1, [985, 59, 131], 59)]; await D.press('KeyB'); out.up = await climb(986.4, 59, 131, Math.PI / 2, (p) => p.y > 63.9 && p.x > 989); out.jem = await meet('jem', ['called across']); out.early = game.state.has('towers_bridged');
    for (let i = 0; i < 4; i++) out.list.push(await put('bridge', 997 + i * 2, 131, 0, 1, [994.6 + (i ? i * 2 - 0.4 : 0), i ? 64.12 : 64, 131], 64)); await D.press('KeyB'); out.ring = await act('roll_ring'); return out;
  }); await shot('twins');
  const meeting = await ev(async () => { for (let i = 0; i < 40 && game.state.mode === 'explore' && !game.state.has('towers_met'); i++) await D.advance(0.1); const out = { mode: game.state.mode }; await D.advance(1.5); return out; }); await shot('towers-meet');
  const met = await ev(async () => { for (let i = 0; i < 30 && !game.state.has('towers_met'); i++) { if (document.querySelector('.dialogue.on button')) await D.talk(); await D.advance(0.2); } await D.advance(2); const at = (id) => game.story.people.find((p) => p.id === id).actor; return { met: game.state.has('towers_met'), gap: at('jem').distanceTo(at('piers').x, at('piers').z), piers: await meet('piers') }; });
  check(run, 'towers', 'Two ladders and four decks join the towers. The watchmen meet, and the ring is found on the way', all(twins.list) && twins.up && twins.jem === 'ok' && !twins.early && twins.ring === 'ok' && meeting.mode === 'dialogue' && met.met && met.gap < 3 && met.piers === 'ok', JSON.stringify({ twins, meeting, met }));

  const east = await ev(async () => {
    const out = { list: [] }, p = game.player; p.place(1024, 59, 95, 0); await D.advance(0.3); out.list.push(await put('ramp', 1025, 105, 0, 0, [1025, 59, 102.4], 59)); for (let i = 0; i < 2; i++) out.list.push(await put('bridge', 1025, 107 + i * 2, 0, 0, [1025, 60 + 0.1, 105.6 + i * 2], 60)); await D.press('KeyB');
    p.place(1025, 59, 102, 0); out.walk = await climb(1025, 59, 102, 0, (q) => q.z > 111.4); out.y = p.y; out.glass = await act('dawnglass'); game.inventory.equip('dawnglass_pommel'); await D.advance(0.3); out.hilt = game.state.data.equipment.solaraFitting; out.lit = game.scene.meshes.some((m) => m.name === 'dawnglass'); return out;
  }); await shot('east-tower');
  check(run, 'east', 'A ramp and two decks reach the east tower. The dawnglass fits Solara\'s hilt and can be seen there', all(east.list) && east.walk && Math.abs(east.y - 60) < 0.2 && east.glass === 'ok' && east.hilt === 'dawnglass_pommel' && east.lit, JSON.stringify(east));
  const high = await ev(async () => {
    const out = { list: [] }, p = game.player; for (let i = 0; i < 2; i++) out.list.push(await put('bridge', 1025, 119 + i * 2, 0, 0, [1025, 60 + (i ? 0.12 : 0), 116.4 + i * 2], 60)); await D.press('KeyB'); out.over = await climb(1025, 60, 116.6, 0, (q) => q.z > 122.8);
    for (let i = 0; i < 4; i++) out.list.push(await put('ladder', 1025, 126, i, 0, [1025, 60, 122.9], 60)); await D.press('KeyB'); out.up = await climb(1025, 60, 124.2, 0, (q) => q.y > 69.9 && q.z > 127); out.plate = await act('old_plate'); game.inventory.equip('thrale_plate'); await D.advance(0.3); out.model = game.kael.look.model; out.armour = game.stats.armour; p.place(1024.4, 70, 128, 3.6); game.camera.yaw = 0.5; game.camera.pitch = 0.1; await D.advance(1); return out;
  }); await shot('high-tower');
  check(run, 'high', 'The longest climb ends at the general\'s old plate, which Kael can be seen wearing', all(high.list) && high.over && high.up && high.plate === 'ok' && high.model === 'kaelPlate', JSON.stringify(high));

  const roll = await ev(async () => { game.player.place(1001, 54, 98, 0); await D.advance(1); game.story.refresh(); const out = { kerrow: await meet('kerrow', ['took off their helmets']) }; await D.advance(0.3); out.told = game.state.has('m_reported'); out.sit = await (async () => { await go(1001, 54, 111, 0.8); game.player.place(1001, 54, 110.2, Math.PI); await D.advance(0.2); await D.press('KeyE'); await D.advance(2); return game.state.mode; })(); return out; }); await shot('roll');
  const end = await ev(async () => { for (let i = 0; i < 80 && game.state.mode !== 'explore'; i++) { if (document.querySelector('.dialogue.on button')) await D.talk(); await D.advance(0.2); } return { heard: game.state.has('m_roll_called'), next: game.quests.step.id }; });
  check(run, 'roll', 'The roll is called at the fire, the dead below answer, and the way down opens', roll.kerrow === 'ok' && roll.told && roll.sit === 'dialogue' && end.heard && end.next === 'm_down', JSON.stringify({ roll, end }));
  const after = await ev(async () => { await D.advance(0.5); game.save(); return ['ok', game.state.mode, game.state.data.built.length]; });
  await ev(() => D.press('KeyM')); await shot('map'); await ev(() => D.press('KeyM')); await ev(() => D.press('KeyI')); await shot('inventory'); await ev(() => D.press('KeyI'));
  await g.page.reload(); await g.page.waitForFunction(() => window.game?.engine, null, { timeout: 90000, polling: 250 }); await g.page.addScriptTag({ path: join(root, 'tests/e2e/driver.js') });
  const again = await ev(async () => { [...document.querySelectorAll('.menu.on button')].find((x) => x.innerText.includes('Continue Chapter Two'))?.click(); await D.advance(1); const at = (id) => game.story.people.find((p) => p.id === id).actor; return { built: game.build.plan.pieces.length, model: game.kael.look.model, kerrow: at('kerrow').z > 100, piers: at('piers').x < 1000 }; });
  check(run, 'save', 'Everything built, worn and settled is the same after closing the page', after[0] === 'ok' && after[1] === 'explore' && again.built === after[2] && again.built === 16 && again.model === 'kaelPlate' && again.kerrow && again.piers, JSON.stringify({ after, again }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** The end of Chapter Two: the vault once, and then the offer answered both ways from the same save. */
/** Lets scenes play themselves, and fights the bosses. */
function sceneHands() {
  /** Lets scenes, films and fights run until something is true. Talks and fights on the way. */
  window.pump = async (done, answers = [], steps = 900) => { let falls = 0; for (let i = 0; i < steps; i++) { if (done()) return { ok: true, falls }; if (game.state.mode === 'combat' && game.stage.current && !pump.hold) await D.fight(P.boss); const again = document.querySelector('.menu.on.defeat button'); if (again) { falls++; again.click(); await D.real(0); } const paper = !done() && document.querySelector('.paper-wrap.on button'); if (paper && pump.step) { await D.real(130); paper.click(); await D.real(0); } if (!done() && document.querySelector('.dialogue.on button')) { if (pump.step) { await D.real(130); const all = [...document.querySelectorAll('.dialogue.on .choices button')]; (all.find((b) => answers.some((a) => b.innerText.includes(a))) ?? all.at(-1))?.click(); await D.real(0); } else await D.talk(answers); } await D.advance(0.1); } return { ok: false, falls, mode: game.state.mode, said: D.text().slice(0, 80) }; };
  P.boss = (c, ids) => { const has = (x) => ids.includes(x), h = c.player.stats.health / c.player.stats.maxHealth, heavy = c.enemies.some((_, n) => c.canBreak(n)); if (has('beat') && c.rule.meter.value >= 50 && !heavy) return 'beat'; return h < 0.45 && has('potion') ? 'potion' : h < 0.45 && has('solara_heal') ? 'solara_heal' : heavy && c.lastAction !== 'umbra_strike' && has('umbra_strike') ? 'umbra_strike' : heavy ? (has('solara_shield') ? 'solara_shield' : 'defend') : c.lastAction === 'attack' && c.enemies.length === 1 ? 'defend' : 'attack'; };
}

async function finale() {
  const run = 'finale', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g;
  await ev(builderHands); await ev(sceneHands);
  await ev(async () => {
    D.timing = 'perfect'; game.startChapter(2, false); const f = ['m_ravine', 'm_timber', 'm_crossed', 'm_challenged', 'm_named', 'm_admitted', 'm_arrived', 'seen_m_yard', 'm_ward_seen', 'm_pell_met', 'm_watch_found', 'm_reported', 'm_roll_called', 'towers_met', 'taught_open', 'taught_piece', 'beat_bastion_nameless', 'beat_pass_nameless']; for (const x of f) game.state.set(x);
    for (const id of ['garrison_mail', 'white_cloak']) { game.inventory.add(id); game.inventory.equip(id); } game.stats.addXp(700); while (game.stats.attributePoints) game.stats.spendPoint(['might', 'vigour', 'guard'][game.stats.attributePoints % 3]); game.inventory.add('potion', 3); game.inventory.add('timber', 40); game.stats.restore();
    game.player.place(1014, 54, 127, 0); game.world.sync(true); await D.advance(1);
    // Notes every death scene that is played. The captain's is skipped after two seconds, and the others are watched.
    window.films = []; let request = null, said = null; const play = game.cinema.update.bind(game.cinema);
    game.cinema.update = (dt) => { play(dt); const now = game.cinema.showing; if (!now || now.ending) return; if (now.request !== request) { request = now.request; films.push({ who: request.boss.model.look?.model, seconds: request.film.seconds, captions: 0, all: request.film.captions.length, time: 0, others: request.others?.length ?? 0 }); }
      const f = films.at(-1); f.time = now.time; const c = document.querySelector('.cinema.speaking .film-words')?.innerText; if (c && c !== said) f.captions++; said = c; if (films.length === 3 && now.time > 2) D.tap('KeyX'); };
  });
  const down = await ev(async () => { const star = game.quests.target[0], r = await act('vault_door'); await pump(() => game.state.mode === 'explore'); await D.advance(0.5); return { star, r, y: game.player.y, step: game.quests.step.id, star2: game.quests.target, inside: game.world.collision.limit(1100, 5, -14) === null }; }); await shot('landing');
  check(run, 'down', 'The black door in the ward leads down to the vault, and the yellow star points on', down.star === 1017 && down.r === 'ok' && down.y === -14 && down.step === 'm_ranks' && down.star2[2] === 80, JSON.stringify(down));
  const muster = await ev(async () => { const w = await D.walk(1100, -14, 22, 0.8); for (let i = 0; i < 60 && !document.querySelector('.combat button'); i++) await D.advance(0.1); await D.advance(1.5); return { w, mode: game.state.mode, at: D.pos() }; }); await shot('muster');
  const passed = await ev(async () => { const a = await pump(() => game.state.mode === 'explore'); await D.advance(0.3); return { a, beat: game.state.has('beat_vault_muster') }; });
  check(run, 'muster', 'The first hall springs its ambush well inside the room, and can be won', muster.mode === 'combat' && muster.at[2] > 18.5 && passed.beat, JSON.stringify({ muster, passed }));
  const niches = await ev(async () => { const p = game.player; await D.walk(1100, -14, 45, 1); await pump(() => game.state.mode === 'explore' && game.state.has('beat_vault_niches'), [], 200); if (!game.state.has('beat_vault_niches')) { const q = game.story.patrols.find((x) => x.def.id === 'vault_niches'); await D.walk(q.actors[0].x, -14, q.actors[0].z, 1.5); await pump(() => game.state.has('beat_vault_niches') && game.state.mode === 'explore', [], 200); }
    const out = { beat: game.state.has('beat_vault_niches'), list: [] }; for (let i = 0; i < 2; i++) out.list.push(await put('ladder', 1092, 49, i, 3, [1096, -14, 49], -14)); await D.press('KeyB'); out.up = await climb(1094.6, -14, 49, -Math.PI / 2, (q) => q.y > -9.1 && q.x < 1091.6); return out; }); await shot('gallery');
  const guard = await ev(async () => { const out = { got: await act('nightiron') }; game.inventory.equip('nightiron_guard'); await D.advance(0.3); out.worn = game.state.data.equipment.umbraFitting; game.player.place(1106, -14, 49, 1.5); await D.advance(0.3); out.watch = await act('west_watch', ['Dunn. Ferris']); await pump(() => game.state.mode === 'explore'); out.called = game.state.has('watch_called'); out.gone = !game.story.people.some((p) => p.id === 'watch'); return out; });
  check(run, 'niches', 'Two ladders reach the gallery and the Nightiron Guard, and Dunn and Ferris are called back', niches.beat && all(niches.list) && niches.up && guard.got === 'ok' && guard.worn === 'nightiron_guard' && guard.called && guard.gone, JSON.stringify({ niches, guard }));
  const met = await ev(async () => { const w = await D.walk(1100, -14, 74, 0.8); await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button')); await D.advance(0.6); return w; }); await shot('first-rank');
  const fight = await ev(async () => { pump.hold = true; await pump(() => !!document.querySelector('.combat.on .actions button')); pump.hold = false; await D.advance(1.2); return D.pos(); }); await shot('first-rank-fight');
  const rank = await ev(async () => { const r = await pump(() => game.state.has('m_rank_stilled') && game.state.mode === 'explore', ['Count them']); await D.advance(0.5); return { r, level: game.stats.level, step: game.quests.step.id }; }); await shot('stilled');
  check(run, 'rank', 'The First Rank is met in the middle of the last hall, and can be beaten', met === 'dialogue' && fight[2] > 70 && rank.r.ok && rank.step === 'm_offer', JSON.stringify({ met, fight, rank }));
  const hall = await ev(async () => { const out = { read: await act('second_inscription'), up: await act('vault_rise') }; await pump(() => game.state.mode === 'explore'); out.y = game.player.y; out.in = await act('hall_enter'); await pump(() => game.state.mode === 'explore'); await D.advance(0.5); out.hall = game.player.y; return out; }); await shot('banner-hall');
  await ev(() => { game.save(); window.before = structuredClone(game.state.data); });
  check(run, 'hall', 'The old stair leads up to the ward, and the General receives Kael', hall.read === 'ok' && hall.up === 'ok' && hall.y === 54 && hall.in === 'ok' && Math.abs(hall.hall + 6) < 0.3, JSON.stringify(hall));

  const ending = async (choice, words, fight, names) => {
    const asked = await ev(async () => { const w = await D.walk(1150, -6, 19.8, 0.5); await D.advance(0.3); await D.press('KeyE'); await D.advance(0.8); return [w, game.state.mode]; }); await shot(`${choice}-thrale`);
    const begun = await ev(async ({ words }) => { pump.hold = true; const r = await pump(() => !!document.querySelector('.combat.on .actions button'), ['Sit down', ...words]); pump.hold = false; await D.advance(1.5); return { r, at: D.pos(), foes: game.stage.current?.enemies.map((e) => e.def.id) }; }, { words }); await shot(`${choice}-fight`);
    const over = await ev(async ({ words }) => { pump.step = true; return pump(() => game.state.has('m_battle_won'), words); }, { words });
    const march = await ev(async ({ words }) => { const r = await pump(() => !!document.querySelector('.dialogue.on button') && game.story.people.filter((p) => p.id === 'extra').length > 15, words); await D.advance(1.5); return r; }, { words }); await shot(`${choice}-march-1`);
    await ev(async () => { for (let i = 0; i < 9 && !D.text().includes('Pell'); i++) { document.querySelector('.dialogue.on button')?.click(); await D.advance(1); await D.real(130); } await D.advance(1.2); }); await shot(`${choice}-march-2`);
    const end = await ev(async () => { pump.step = false; const r = await pump(() => !!document.querySelector('.menu.on.ending')); return { r, text: document.querySelector('.menu.on.ending')?.innerText.replace(/\n+/g, ' | ') }; }); await shot(`${choice}-end`);
    const after = await ev(async () => { await click('Keep exploring'); await D.advance(0.5); const s = game.state.data; return { mode: game.state.mode, left: ['kerrow', 'ansel', 'pell', 'lowrie'].map((id) => game.story.people.some((p) => p.id === id)), step: game.quests.step.id, xp: s.stats.level * 10000 + s.stats.xp, thrale: game.story.people.some((p) => p.id === 'thrale'), extra: game.story.people.filter((p) => p.id === 'extra').length }; });
    check(run, choice, names, asked[1] === 'dialogue' && begun.r.ok && begun.foes.includes(fight) && over.ok && march.ok && /End of Chapter Two/.test(end.text) && after.mode === 'explore' && after.left.join() === 'false,false,true,true' && after.step === 'm_free' && !after.thrale && !after.extra, JSON.stringify({ asked, begun, over, march, end, after })); return after;
  };
  const refused = await ending('refuse', ['No. I will not'], 'thrale', 'Refusing leads to the duel in the yard, the General\'s death and the march under Sergeant Kerrow');
  const swords = () => ev(() => game.scene.transformNodes.filter((n) => n.name === 'standing-sword').length), left = await swords();
  // The same evening again, from just before the offer.
  await ev(async () => { game.begin(structuredClone(window.before)); game.world.sync(true); await D.advance(1); });
  const accepted = await ending('accept', ['I accept', 'Let them go down'], 'kings_guard', 'Accepting leads to the battle on the road, the captain\'s surrendered men and the march under General Thrale');
  const films = await ev(() => window.films), whole = (f, others) => f && f.time > f.seconds - 0.3 && f.captions === f.all && f.others === others, after = await ev(() => ({ playing: game.cinema.playing, lens: game.camera.camera.fov, bars: getComputedStyle(document.querySelector('.cinema')).visibility }));
  check(run, 'films', 'The First Rank, the General and the captain each have a death scene. Two are watched and one is skipped', films.length === 3 && whole(films[0], 2) && whole(films[1], 0) && films[2].time < 3 && films[2].others === 2 && left === 2 && await swords() === 1 && !after.playing && after.lens === 0.95 && after.bars === 'hidden', JSON.stringify({ films, left, after }));
  check(run, 'fair', 'Both answers earn the same experience', refused.xp === accepted.xp, `${refused.xp} and ${accepted.xp}`);
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** Chapter Three from the menu to its last scene. The end is played both ways: with the cat and the bell rung, and without either. */
async function city() {
  const run = 'city', profile = mkdtempSync(join(tmpdir(), 'souls-')); let g = await open(run, profile); const { ev, shot } = g; await ev(sceneHands);
  // A finished Chapter Two is put in its place, so that carrying Kael over can be tested as well.
  const own = await ev(async () => { game.startChapter(2, false); Object.assign(game.state.data.flags, { chapter_two_complete: true, m_choice: 'accept' }); game.state.data.gold = 77; game.save(); game.toMenu(); const r = [await chapter('Three'), await click('Bring my own Kael'), await click('Normal')]; await D.advance(1); const out = { r, gold: game.state.data.gold, chapter: game.chapter, choice: game.state.data.flags.m_choice, x: game.player.x, old: !!game.saves.load(2)?.flags.chapter_two_complete }; game.toMenu(); return out; });
  check(run, 'carry', 'Kael comes to the city from Chapter Two with what he owns and what he chose, and his old save stays', all(own.r) && own.gold === 77 && own.chapter === 3 && own.choice === 'accept' && own.x > 1900 && own.old, JSON.stringify(own));
  const start = await ev(async () => { const r = [await chapter('Three'), await click('Start with a ready-made Kael')]; if (document.querySelector('.menu.on').innerText.includes('Are you sure')) r.push(await click('Start again')); r.push(await click('Normal')); await D.advance(1); D.timing = 'perfect'; return { r, mode: game.state.mode, level: game.stats.level, step: game.quests.step.id }; }); await shot('start');
  check(run, 'start', 'Chapter Three starts from the menu with a ready-made Kael', all(start.r) && start.mode === 'explore' && start.level === 8 && start.step === 'c_enter', JSON.stringify(start));

  const street = await ev(async () => { const r = [await act('gate_chalk'), await act('gate_order'), await act('way_chest'), await act('bench_tin')]; return r; }); await shot('lantern');
  check(run, 'street', 'The King\'s Way and Lantern Street can be walked, past or through whoever is there', all(street), bad(street));
  const home = await ev(async () => {
    const out = { r: [] }, before = game.inventory.count('timber'), pile = game.world.pilesNear?.() ?? null; void pile;
    out.r.push(await go(1981.5, 0, -46.6, 1)); await D.press('KeyE'); await D.advance(1.2); out.gathered = game.inventory.count('timber') - before; game.inventory.add('timber', 10); game.inventory.add('stone', 5);
    out.r.push(await go(1967, 0, -49, 1)); await D.advance(0.5); for (const id of ['home_roof_fix', 'home_door_fix', 'home_hearth_fix']) out.r.push(await act(id)); await pump(() => game.state.has('home_done') && game.state.mode === 'explore', [], 200); out.done = game.state.has('home_done'); return out; }); await shot('home');
  const slept = await ev(async () => { const h = game.state.data.sky.hour; game.stats.damage(30); const r = [await act('home_trunk'), await act('home_rest')]; await pump(() => game.state.mode === 'explore', [], 100); return { r, full: game.stats.health === game.stats.maxHealth, hours: (game.state.data.sky.hour - h + 24) % 24 }; });
  check(run, 'home', 'Kael\'s old lodging can be mended with timber and stone, and slept in', home.r[0] === 'arrived' && home.gathered > 0 && all(home.r.slice(2)) && home.done && all(slept.r) && slept.full && slept.hours > 5.9 && slept.hours < 6.5, JSON.stringify({ home, slept }));

  // The canal. The swords give three hints, and the cat is in the cistern beside it.
  const quay = await ev(async () => { const w = await go(2014, 0, -20, 1.2), said = []; const think = game.hud.think.bind(game.hud); game.hud.think = (t, ...a) => { said.push(t); return think(t, ...a); }; for (let i = 0; i < 3; i++) { await D.press('KeyF'); await D.advance(2.7); } game.hud.think = think; return { w, said, step: game.quests.step.id }; }); await shot('locks');
  check(run, 'hints', 'Listening to the swords beside a puzzle gives a small hint, a plainer one and then the next step', quay.step === 'c_locks' && quay.said.some((t) => t.startsWith('Solara')) && quay.said.some((t) => t.startsWith('Umbra: "The pump')) && quay.said.some((t) => /"Turn the (sun wheel|leaf wheel|pump) once/.test(t)), JSON.stringify(quay));
  await ev(async () => { window.before = structuredClone(game.state.data); const i = D.find('cistern_look'); await go(...i.at, 1.2); await D.press('KeyE'); await D.advance(1.6); }); await shot('cistern');
  await ev(async () => { pump.step = true; await pump(() => D.text().includes('washes'), ['save the cat']); await D.advance(1); }); await shot('cat');
  const asked = await ev(async () => { await pump(() => !!document.querySelector('.name-box'), ['come with me']); await D.real(250); pump.step = false; return { box: !!document.querySelector('.name-box'), focus: document.activeElement?.className, disabled: document.querySelector('.name-row button').disabled }; });
  await g.page.keyboard.type('Im {the} bean 1', { delay: 15 }); await shot('naming'); const typed = await ev(() => ({ value: document.querySelector('.name-box').value, mode: game.state.mode, open: game.mapUI.isOpen || !!document.querySelector('.menu.on') })); await g.page.keyboard.press('Enter');
  const named = await ev(async () => { await D.advance(0.3); const said = D.text(); await pump(() => game.state.mode === 'explore'); return { said, name: game.state.data.flags.cat_name, withKael: game.state.has('cat_with'), saved: game.saves.load(3)?.flags.cat_name }; });
  check(run, 'cat', 'Kael saves the cat, keeps it, and the player types its name. No key reaches the game meanwhile', asked.box && asked.focus === 'name-box' && asked.disabled && typed.value === 'Im {the} bean 1' && typed.mode !== 'explore' && !typed.open && named.name === 'Im the bean 1' && named.said.includes('Im the bean 1') && named.withKael && named.saved === named.name, JSON.stringify({ asked, typed, named }));
  const walk = await ev(async () => { const c = game.cityLife.cat, far = []; for (const [x, z] of [[2012, -22], [1985, -21]]) { await go(x, 0, z, 1); await D.advance(4.5); far.push(Math.round(c.distanceTo(game.player.x, game.player.z) * 10) / 10); } const near = game.cityLife.offers()[0]; return { far, prompt: near?.prompt, found: game.cityLife.sniffed ?? null }; }); await shot('cat-found');
  check(run, 'follows', 'The cat keeps beside Kael, can be stroked, and stops where something is hidden', walk.far[0] < 5 && walk.prompt.includes('Im the bean 1') && walk.found === 'quay_barrel', JSON.stringify(walk));
  const stroked = await ev(async () => { const c = game.cityLife.cat, p = game.player; c.place(p.x + 0.9, p.y, p.z + 0.4); game.cityLife.offers()[0].use(); await D.advance(1.6); const during = { on: c.stroked, near: c.distanceTo(p.x, p.z) < 1.4, offers: game.cityLife.offers().length }; await D.advance(3); return { during, after: c.stroked, offers: game.cityLife.offers().length }; });
  check(run, 'stroke', 'The cat stands under Kael\'s hand to be stroked, and afterwards can be stroked again', stroked.during.on && stroked.during.near && stroked.during.offers === 0 && !stroked.after && stroked.offers === 1, JSON.stringify(stroked));
  const over = await ev(async () => { const r = [await act('quay_barrel'), await act('sluice_0'), await act('sluice_2'), await act('sluice_0')], level = game.state.has('ch3_level'); await D.advance(6); return { r, level, marks: game.state.data.flags.locks }; }); await shot('barge');
  const crossed = await ev(async () => { const w = await go(2006.8, 0, 2, 1); return { w, crossed: game.state.has('ch3_crossed'), at: D.pos() }; });
  check(run, 'locks', 'Three turns of the wheels float the barge level, and Kael walks across it', all(over.r) && over.level && over.marks === '2,2,0' && crossed.w === 'arrived' && crossed.crossed && crossed.at[1] > -0.5, JSON.stringify({ over, crossed }));

  const lane = await ev(async () => { const r = [await act('grating_out')]; await pump(() => game.state.mode === 'explore' && game.state.has('ch3_grating'), [], 100); await D.advance(1); r.push(await act('lane_chest')); return r; }); await shot('lane');
  check(run, 'shortcut', 'The cat opens the grating behind the almshouse', all(lane), bad(lane));
  const idony = await ev(async () => { const w = await go(2023, 0, 21.3, 1); return w; }); await shot('almshouse');
  const met = await ev(async () => { const r = await meet('idony', ['I kept the copy', 'What will the bell do', 'There is a cat', 'Keep walking']); await pump(() => game.state.mode === 'explore'); return { r, met: game.state.has('idony_met'), told: game.state.data.flags.idony_told, step: game.quests.step.id }; });
  check(run, 'idony', 'Dame Idony is in the almshouse with the sleepers, and sends Kael to the tower', idony === 'arrived' && met.met && met.told === 'forgiven' && met.step === 'c_tower', JSON.stringify({ idony, met }));

  const tower = await ev(async () => { await go(1984, 0, 20, 1); await D.walk(1974, 0, 20, 1); for (let i = 0; i < 40 && game.state.mode === 'explore'; i++) await D.advance(0.1); pump.step = true; pump.hold = true; await pump(() => game.state.mode === 'combat' && !!game.stage.current, []); await D.advance(1.5); return { mode: game.state.mode, foes: game.combat?.enemies?.map((e) => e.def?.id ?? e.name) ?? null, at: D.pos() }; }); await shot('wardens');
  const rang = await ev(async () => { pump.step = pump.hold = false; const r = await pump(() => game.state.mode === 'explore' && game.state.has('ch3_wardens')); return { r, left: game.story.people.filter((p) => p.id === 'warden').length }; });
  check(run, 'wardens', 'The two wardens are fought in the middle of the tower, and leave', tower.mode === 'combat' && rang.r.ok && rang.left === 0, JSON.stringify({ tower, rang }));
  const ropes = await ev(async () => { const r = [await act('ringers_board'), await act('pull_0')], wrong = game.state.data.flags.rung; for (const i of [2, 0, 3, 1]) r.push(await act(`pull_${i}`)); return { r, wrong, done: game.state.has('ch3_ropes') }; }); await shot('ropes');
  check(run, 'ropes', 'The four ropes open the stair, in the order of the rhyme, and a wrong one starts it again', all(ropes.r) && ropes.wrong === '' && ropes.done, JSON.stringify(ropes));
  const up = await ev(async () => { const r = [await act('climb_up')]; await pump(() => game.state.mode === 'explore' && game.player.y > 20, [], 100); return { r, y: game.player.y, limit: game.world.collision.limit(1971, 20, 24) }; }); await shot('belfry');
  const view = await ev(async () => { const r = await act('belfry_view'); return r; });
  await ev(async () => { const i = D.find('great_bell'); await go(...i.at, 1.4); await D.press('KeyE'); await D.advance(1.6); }); await shot('bell');
  const bell = await ev(async () => { window.atBell = structuredClone(game.state.data); await pump(() => game.state.mode === 'explore', ['Ring the bell']); return { bell: game.state.data.flags.ch3_bell, step: game.quests.step.id }; });
  const down = await ev(async () => { const r = await act('climb_down'); await pump(() => game.state.mode === 'explore' && game.player.y < 2, [], 100); return { r, y: game.player.y }; });
  check(run, 'bell', 'The belfry can be reached, the great bell can be rung, and Kael can come down again', all(up.r) && up.y > 20 && view === 'ok' && bell.bell === 'rung' && down.r === 'ok' && down.y < 1, JSON.stringify({ up, view, bell, down }));

  const undone = await ev(async () => { const r = [await act('king_1'), await act('king_3')], turned = game.state.data.flags.kings; game.pause(); const c = await click('Start this puzzle again'); await D.advance(0.3); return { r, turned, c, kings: game.state.data.flags.kings, mode: game.state.mode }; });
  check(run, 'again', 'The four kings can be put back from the pause menu', all(undone.r) && undone.turned === '0,1,2,2' && undone.kings === '0,0,2,1' && undone.mode === 'explore', JSON.stringify(undone));
  const court = await ev(async () => { const r = [await act('plinth_0')], turns = [2, 1, 1, 3]; for (let i = 0; i < 4; i++) for (let n = 0; n < turns[i]; n++) r.push(await act(`king_${i}`)); await D.advance(2); return { r, open: game.state.has('ch3_kings'), kings: game.state.data.flags.kings }; }); await shot('court');
  check(run, 'kings', 'The four kings, turned to face what each of them looked at, open the palace', all(court.r) && court.open, JSON.stringify(court));
  // Notes the death scene, which is watched to the end.
  await ev(() => { window.film = { time: 0, captions: 0 }; let said = null; const play = game.cinema.update.bind(game.cinema); game.cinema.update = (dt) => { play(dt); const now = game.cinema.showing; if (!now || now.ending) return; film.time = now.time; film.seconds = now.request.film.seconds; film.all = now.request.film.captions.length; const c = document.querySelector('.cinema.speaking .film-words')?.innerText; if (c && c !== said) film.captions++; said = c; }; });
  const hall = await ev(async () => { await go(2000, 0, 66, 1.5); const w = await D.walk(2000, 0, 77, 1.5); pump.step = true; pump.hold = true; await pump(() => game.state.mode === 'combat' && !!game.stage.current, []); await D.advance(1.5); return { w, mode: game.state.mode, at: D.pos() }; }); await shot('herald');
  await ev(async () => { pump.step = pump.hold = false; P.kept = P.boss; P.boss = (c, ids) => { const id = P.kept(c, ids); return id === 'umbra_strike' && c.round % 2 === 1 ? (c.enemies[0].intent.heavy ? (ids.includes('solara_shield') ? 'solara_shield' : 'defend') : 'attack') : id; }; await pump(() => game.cinema.playing && film.time > 9.5); }); await shot('film-1');
  await ev(async () => { await pump(() => film.time > 13.6); }); await shot('film-2');
  const quill = await ev(async () => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('ch3_herald')); return { r, film: window.film, there: game.story.people.some((p) => p.id === 'herald'), lens: game.camera.camera.fov }; });
  check(run, 'herald', 'The King\'s Herald is fought in the throne hall, and has a death scene', hall.mode === 'combat' && quill.r.ok && !quill.there && quill.film.time > quill.film.seconds - 0.3 && quill.film.captions === quill.film.all && quill.lens === 0.95, JSON.stringify({ hall, quill }));
  await ev(async () => { await act('crown'); window.beforeEnd = structuredClone(game.state.data); }); await shot('throne');

  const ending = async (name) => {
    const slab = await ev(async () => { const i = D.find('fallen_slab'), w = await go(...i.at, 1.3); await D.press('KeyE'); pump.step = true; const r = await pump(() => game.story.people.filter((p) => p.id === 'column').length > 10); await D.advance(2); return { w, r }; }); await shot(`${name}-army`);
    const called = await ev(async () => { const said = []; const r = await pump(() => { const t = D.text(); if (t && said.at(-1) !== t) said.push(t); return !!document.querySelector('.dialogue.on button') && !game.story.people.some((p) => p.id === 'column'); }); await D.advance(1.2); return { r, said }; }); await shot(`${name}-voice`);
    const end = await ev(async () => { const said = []; const r = await pump(() => { const t = D.text(); if (t && said.at(-1) !== t) said.push(t); return !!document.querySelector('.menu.on.ending'); }); pump.step = false; return { r, said: said.join(' | '), text: document.querySelector('.menu.on.ending')?.innerText.replace(/\n+/g, ' | ') ?? '' }; }); await shot(`${name}-end`);
    const after = await ev(async () => { await click('Keep exploring'); await D.advance(0.6); return { mode: game.state.mode, step: game.quests.step?.id ?? null, army: game.story.people.filter((p) => p.id === 'army').length, complete: game.state.has('chapter_three_complete') }; });
    return { slab, called: called.said, end, after };
  };
  const kept = await ending('kept');
  check(run, 'end', 'The chapter ends with the army at the gate and a voice that knows the cat\'s name', kept.slab.r.ok && kept.end.r.ok && [...kept.called, kept.end.said].join(' ').includes('Im the bean 1') && kept.end.text.includes('End of Chapter Three') && kept.after.mode === 'explore' && kept.after.complete && kept.after.army === 7, JSON.stringify(kept));

  // The other way: the strongbox instead of the cat, a silent bell, and an army under General Thrale.
  const lost = await ev(async () => { game.begin(structuredClone(window.before)); game.world.sync(true); await D.advance(1); const gold = game.state.data.gold, r = await act('cistern_look', ['Wind up the strongbox']); await pump(() => game.state.mode === 'explore'); return { r, gold: game.state.data.gold - gold, fate: game.state.data.flags.cat_fate, offers: game.cityLife.offers().length, seen: game.cityLife.cat.meshes?.[0]?.isEnabled?.() ?? null }; });
  const silent = await ev(async () => { const d = structuredClone(window.atBell); delete d.flags.cat_with; delete d.flags.cat_name; d.flags.cat_fate = 'lost'; d.flags.m_choice = 'accept'; game.begin(d); game.world.sync(true); await D.advance(1); const r = await act('great_bell', ['Let go of the rope']); await pump(() => game.state.mode === 'explore'); return { r, bell: game.state.data.flags.ch3_bell, sleepers: game.world.city.sleepers.isEnabled() }; });
  await ev(async () => { const d = structuredClone(window.beforeEnd); delete d.flags.cat_with; delete d.flags.cat_name; Object.assign(d.flags, { cat_fate: 'lost', ch3_bell: 'silent', m_choice: 'accept', boy_below: true }); game.begin(d); game.world.sync(true); await D.advance(1); });
  const alone = await ending('alone');
  check(run, 'other', 'The other choices work too: the strongbox, the silent bell, and an ending without a cat', lost.r === 'ok' && lost.gold === 180 && lost.fate === 'lost' && lost.offers === 0 && silent.r === 'ok' && silent.bell === 'silent' && !silent.sleepers && alone.end.r.ok && !alone.end.said.includes('bean') && alone.after.complete, JSON.stringify({ lost, silent, alone }));

  const map = await ev(async () => { await D.press('KeyM'); return { open: game.mapUI.isOpen, title: document.querySelector('.map h1').innerText }; }); await shot('map'); await ev(() => D.press('KeyM'));
  await ev(() => game.save()); await g.context.close(); g = await open(run, profile);
  const again = await g.ev(async () => { const title = document.querySelector('.menu.on .sub').innerText, r = await click('Continue Chapter Three'); await D.advance(0.6); return { title, r, chapter: game.chapter, complete: game.state.has('chapter_three_complete'), mode: game.state.mode, other: !!game.saves.load(2) }; });
  check(run, 'save', 'The city has its own map and its own save, which the main menu offers first', map.open && /Ostrey/i.test(map.title) && /Chapter Three/.test(again.title) && again.r === 'ok' && again.chapter === 3 && again.complete && again.mode === 'explore' && again.other, JSON.stringify({ map, again }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** Chapter Four from the menu to its last scene and back up the stair to every earlier place. The end is played both ways. */
async function under() {
  const run = 'under', profile = mkdtempSync(join(tmpdir(), 'souls-')); let g = await open(run, profile); const { ev, shot } = g; await ev(sceneHands);
  // A finished Chapter Three goes in first, so that carrying Kael over can be tested as well.
  const own = await ev(async () => { game.startChapter(3, false); Object.assign(game.state.data.flags, { chapter_three_complete: true, m_choice: 'accept', cat_fate: 'saved', cat_with: true, cat_name: 'Biscuit', ch3_bell: 'rung', boy_below: true, idony_met: true }); game.state.data.gold = 91; game.save(); game.toMenu(); const r = [await chapter('Four'), await click('Bring my own Kael'), await click('Normal')]; await D.advance(1); const f = game.state.data.flags, out = { r, gold: game.state.data.gold, chapter: game.chapter, cat: f.cat_name, choice: f.m_choice, x: game.player.x, old: !!game.saves.load(3)?.flags.chapter_three_complete }; game.toMenu(); return out; });
  check(run, 'carry', 'Kael comes down the stair with what he owns, his cat and his choices, and his old save stays', all(own.r) && own.gold === 91 && own.chapter === 4 && own.cat === 'Biscuit' && own.choice === 'accept' && own.x > 2900 && own.old, JSON.stringify(own));
  const start = await ev(async () => { const r = [await chapter('Four'), await click('Start with a ready-made Kael')]; if (document.querySelector('.menu.on').innerText.includes('Are you sure')) r.push(await click('Start again')); r.push(await click('Normal')); await D.advance(0.5); D.timing = 'perfect'; Object.assign(game.state.data.flags, { edda_told: false }); return { r, level: game.stats.level, step: game.quests.step.id }; });
  check(run, 'start', 'Chapter Four starts from the menu with a ready-made Kael', all(start.r) && start.level >= 9 && start.step === 'u_down', JSON.stringify(start));
  const opening = await ev(async () => { const said = []; await D.advance(0.5); await D.walk(3000, -14, 9, 0.8); pump.step = true; await pump(() => { const t = D.text(); if (t && said.at(-1) !== t) said.push(t); return game.story.people.some((p) => p.id === 'idony') && t.includes('Idony'); }, [], 400); await D.advance(1.6); return said; }); await shot('opening');
  const joined = await ev(async () => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('u_opened'), ['Then I should be glad of you']); pump.step = false; await D.advance(2); return { r, ally: game.story.ally?.model ? 'here' : null, flag: game.state.has('with_idony') }; }); await shot('street');
  check(run, 'opening', 'The chapter opens at the foot of the stair, and Dame Idony comes with Kael when he asks', opening.length > 2 && joined.r.ok && joined.ally === 'here' && joined.flag, JSON.stringify({ opening: opening.length, joined }));

  const street = await ev(async () => { const r = []; for (const id of ['u_plaque', 'lamp_book', 'lamp_chest', 'roll_book', 'roll_chest']) r.push(await act(id)); return r; }); await shot('rolls');
  await ev(async () => { game.player.place(3000, -14, 30, 0); game.camera.yaw = 0; await D.advance(1.5); }); await shot('street-2');
  const queue = await ev(async () => { pump.hold = true; const r = []; let q = () => game.story.patrols.find((x) => x.def.id === 'u_queue'); for (let i = 0; i < 6 && game.state.mode === 'explore'; i++) r.push(await D.walk(q().actors[0].x, -14, q().actors[0].z, 1.2)); await D.advance(1.2); return { r, mode: game.state.mode, text: D.text().slice(0, 80) }; }); await shot('queue');
  const fought = await ev(async () => { await pump(() => game.state.mode === 'combat' && !!game.stage.current && !!document.querySelector('.combat.on .actions button'), ['Draw both']); await D.advance(0.8); return { ally: game.stage.current?.ally?.name ?? game.stage.current?.ally ?? null }; }); await shot('ally-fight');
  const won = await ev(async () => { pump.hold = false; const r = await pump(() => game.state.mode === 'explore'); return { r, beat: game.state.has('beat_u_queue'), ally: !!game.story.ally }; });
  check(run, 'ally', 'Dame Idony fights beside Kael by herself, and walks on with him afterwards', !!fought.ally && won.r.ok && won.beat && won.ally, JSON.stringify({ queue, fought, won }));

  const garden = await ev(async () => { const r = [await act('u_barrel'), await act('court_chest'), await act('court_well')]; game.inventory.equip('bronze_harness'); await D.advance(0.4); return { r, worn: game.state.data.equipment.armour ?? game.state.data.equipment }; }); await shot('garden');
  check(run, 'finds', 'The houses along the street can be entered, and the bronze harness is found and worn', all(street) && all(garden.r) && JSON.stringify(garden.worn).includes('bronze_harness'), JSON.stringify({ street, garden }));

  await ev(async () => { await go(3000, -14, 70, 1); await D.advance(1); }); await shot('square');
  const nan = await ev(async () => { const w = await meet('nan', ['Tell me about Sunny', 'Tell me about Moth', 'How do I light', 'I will see to it']); await pump(() => game.state.mode === 'explore'); const b = await act('nan_chest'); game.inventory.equip('dusk_guard'); return { w, b, met: game.state.has('nan_met'), step: game.quests.step.id }; }); await shot('nan');
  check(run, 'nan', 'Nan is in her house, and says what she wants done', nan.met && nan.b === 'ok' && nan.step === 'u_lamps', JSON.stringify(nan));
  // A player who has turned a great many taps: the game says what to do, and the pause menu puts the lamps back.
  const turnedOften = await ev(async () => {
    const menu = () => [...document.querySelectorAll('.menu.on button')].some((b) => b.textContent === 'Start this puzzle again'), out = { r: [], notes: [] }, notice = game.hud.notice.bind(game.hud);
    await go(3000, -14, 76, 1.5); game.pause(); out.before = menu(); game.resume(); await D.press('KeyF'); await D.advance(0.3); out.first = document.querySelector('.thought').textContent; await D.advance(2.4); game.hud.notice = (t, ...a) => { out.notes.push(t); return notice(t, ...a); };
    for (let n = 0; n < 12; n++) { out.r.push(await act(`tap_${[0, 2][n % 2]}`)); } game.hud.notice = notice; out.r.push(await act('tap_1')); out.turned = game.state.data.flags.u_lamps;
    await D.press('KeyF'); await D.advance(0.3); out.said = document.querySelector('.thought').textContent; await D.advance(2.5); game.pause(); out.offered = menu(); return out; }); await shot('again');
  const putBack = await ev(async () => { const r = await click('Start this puzzle again'); await D.advance(0.3); return { r, mode: game.state.mode, lamps: game.state.data.flags.u_lamps, burning: game.world.older.lamps.map((l) => +l.flame.isEnabled()).join(''), saved: game.saves.load(4).flags.u_lamps }; });
  check(run, 'again', 'After many turns the game says how to go on, the swords name a tap at once, and the lamps can be put back from the pause menu', all(turnedOften.r) && turnedOften.first.startsWith('Solara') && !turnedOften.before && turnedOften.notes.some((t) => t.includes('start this puzzle again')) && turnedOften.turned !== '10010' && /Turn the .* tap/.test(turnedOften.said) && turnedOften.offered && putBack.mode === 'explore' && [putBack.lamps, putBack.burning, putBack.saved].every((l) => l === '10010'), JSON.stringify({ turnedOften, putBack }));
  const lamps = await ev(async () => {
    const out = { r: [await act('tap_plate'), await act('basin')], said: [], shut: await act('children_shut') }; await go(3000, -14, 74, 1); const think = game.hud.think.bind(game.hud); game.hud.think = (t, ...a) => { out.said.push(t); return think(t, ...a); };
    for (let n = 0; n < 8 && !game.state.has('lamps_done'); n++) { let tap = -1; for (let i = 0; i < 4 && tap < 0; i++) { await go(3000, -14, 76, 1.5); await D.press('KeyF'); await D.advance(2.7); tap = ['north', 'north-east', 'south-east', 'south-west', 'north-west'].findIndex((x) => out.said.at(-1)?.includes(`Turn the ${x} tap`)); } if (tap < 0) break; out.r.push(await act(`tap_${tap}`)); await D.advance(0.3); }
    game.hud.think = think; out.done = game.state.has('lamps_done'); return out; }); await shot('lamps');
  check(run, 'lamps', 'The five lamps can be lit by following the hints, and the children\'s door opens', all(lamps.r) && lamps.shut === 'ok' && lamps.done, JSON.stringify(lamps));

  const room = await ev(async () => { const w = await go(2971, -14, 82, 1); await pump(() => game.state.mode === 'explore' && game.state.has('room_seen'), [], 200); const c = await act('child_chest'); game.inventory.equip('noon_pommel'); await go(2970.5, -14, 82, 1); game.camera.yaw = -Math.PI / 2; await D.advance(1.5); return { w, c, seen: game.state.has('room_seen') }; }); await shot('children');
  const toys = await ev(async () => {
    const out = { r: [] }, choose = async (text) => { const o = game.underLife.offers().find((x) => x.prompt.includes(text)); if (!o) { out.r.push(`no offer ${text}`); return; } const w = await go(o.x, o.y, o.z, 1); game.player.place(game.player.x, game.player.y, game.player.z, Math.atan2(o.x - game.player.x, o.z - game.player.z)); await D.advance(0.15); const prompt = document.querySelector('.prompt.on')?.innerText ?? ''; if (!prompt.includes(text)) { out.r.push(`${w}, prompt was "${prompt}" for ${text}`); return; } await D.press('KeyE'); await D.advance(0.3); out.r.push('ok'); };
    for (const [toy, bed] of [['night-lamp', 'sun'], ['boots', 'sun'], ['buttons', 'sun'], ['hare', 'moon']]) { await choose(`Take the ${toy === 'boots' ? 'small boots' : toy === 'buttons' ? 'jar of buttons' : toy === 'hare' ? 'cloth hare' : toy}`); await choose(`on the bed with the ${bed}`); }
    out.wrong = !game.state.has('toys_done'); return out; }); await shot('toys');
  const mended = await ev(async () => { const out = { r: [] }, ul = game.underLife; for (let n = 0; n < 5 && game.underLife.offers().some((o) => o.prompt.includes('Take')); n++) { const at = String(game.state.data.flags.u_toys).split(','); if (at[0] === 'moon') break; const lying = ul.offers().find((o) => o.prompt.startsWith('Take back')); await go(lying.x, lying.y, lying.z, 1); game.player.place(game.player.x, game.player.y, game.player.z, Math.atan2(lying.x - game.player.x, lying.z - game.player.z)); await D.advance(0.15); out.r.push(lying.prompt); await D.press('KeyE'); await D.advance(0.2);
      const moon = lying.prompt.includes('night-lamp') || lying.prompt.includes('hare'), o = ul.offers().find((x) => x.prompt.includes(moon ? 'the moon' : 'the sun')); await go(o.x, o.y, o.z, 1); game.player.place(game.player.x, game.player.y, game.player.z, Math.atan2(o.x - game.player.x, o.z - game.player.z)); await D.advance(0.15); await D.press('KeyE'); await D.advance(0.3); if (game.state.has('toys_done')) break; }
    out.flags = game.state.data.flags.u_toys; out.done = game.state.has('toys_done'); window.beforeLetter = null; return out; });
  await ev(async () => { pump.step = true; await pump(() => !!document.querySelector('.paper-wrap.on button'), [], 200); }); await shot('letter');
  const letter = await ev(async () => { const said = []; const b = document.querySelector('.paper-wrap.on button'); await D.real(150); b?.click(); const r = await pump(() => { const t = D.text(); if (t && said.at(-1) !== t) said.push(t); return game.state.mode === 'explore' && game.state.has('u_choice'); }, ['Tell them', 'Read it to them', 'Read it out']); pump.step = false; return { r, said: said.map((s) => s.slice(0, 60)), choice: game.state.data.flags.u_choice, step: game.quests.step.id }; });
  check(run, 'toys', 'The children\'s things can be laid on the wrong beds and moved, and the letter is found and answered', room.seen && room.c === 'ok' && toys.wrong && mended.done && letter.r.ok && letter.step === 'u_gate', JSON.stringify({ room, toys, mended, letter }));
  const answered = await ev(async () => { const w = await meet('nan', ['No, Nan']); await pump(() => game.state.mode === 'explore'); return { w, settled: game.state.has('nan_settled') }; });
  check(run, 'nan2', 'Nan can be told the truth', answered.settled, JSON.stringify(answered));

  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** The second half of Chapter Four: the north gate, the King's guard, the door, and the journeys afterwards. */
async function beneath() {
  const run = 'beneath', profile = mkdtempSync(join(tmpdir(), 'souls-')); let g = await open(run, profile); const { ev, shot } = g; await ev(sceneHands);
  await ev(async () => { game.startChapter(3, false); game.save(); game.startChapter(4, false); const d = structuredClone(game.state.data); for (const f of ['u_opened', 'with_idony', 'idony_met', 'u_street', 'u_square', 'nan_met', 'nan_settled', 'lamps_done', 'room_seen', 'toys_done', 'boy_home', 'corin_saved', 'wren_freed', 'brannoc_helped', 'beat_u_square', 'beat_u_queue', 'taught_ring', 'taught_open']) d.flags[f] = true; Object.assign(d.flags, { u_choice: 'told', cat_fate: 'saved', cat_with: true, cat_name: 'Biscuit', ch3_bell: 'rung' }); game.begin(d); D.timing = 'perfect'; for (const id of ['bronze_harness', 'noon_pommel', 'dusk_guard']) { game.inventory.add(id); game.inventory.equip(id); } game.inventory.add('twins_letter'); game.inventory.add('potion', 3); game.player.place(3000, -14, 90, 0); game.world.sync(true); await D.advance(1); });
  const gate = await ev(async () => { const r = [await act('gate_open')]; await pump(() => game.state.mode === 'explore' && game.state.has('u_gate'), [], 100); await D.advance(2); r.push(await go(3000, -20, 115, 1)); r.push(await act('niche_ring')); r.push(await go(3000, -20, 125.5, 1)); return { r, y: game.player.y }; }); await shot('servants');
  check(run, 'gate', 'The swords open the north gate, and the second stair leads down', gate.r[0] === 'ok' && gate.r[1] === 'arrived' && gate.r[2] === 'ok' && Math.abs(gate.y + 20) < 0.3, JSON.stringify(gate));
  await ev(() => { game.save(); window.atGuard = structuredClone(game.state.data); window.films = []; let request = null, said = null; const play = game.cinema.update.bind(game.cinema); game.cinema.update = (dt) => { play(dt); const now = game.cinema.showing; if (!now || now.ending) return; if (now.request !== request) { request = now.request; films.push({ time: 0, seconds: request.film.seconds, captions: 0, all: request.film.captions.length }); } const f = films.at(-1); f.time = now.time; const c = document.querySelector('.cinema.speaking .film-words')?.innerText; if (c && c !== said) f.captions++; said = c; }; });
  const guard = await ev(async () => { await D.walk(3000, -20, 136, 0.8); pump.step = true; pump.hold = true; await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button')); await D.advance(0.6); return D.pos(); }); await shot('guard-talk');
  const fight = await ev(async () => { await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button')); await D.advance(1.3); return { at: D.pos(), foes: game.stage.current.enemies.length, status: game.stage.current.rule.status(game.stage.current) }; }); await shot('guard-fight');
  const yielded = await ev(async () => { pump.hold = false; const r = await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button')); await D.advance(0.6); return r; }); await shot('guard-yield');
  const relief = await ev(async () => { const r = await pump(() => game.cinema.playing && films.length && films.at(-1).time > 8, ['relieved']); return r; }); await shot('film-relieved');
  const freed = await ev(async () => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('u_guard'), ['relieved']); await D.advance(0.5); return { r, fate: game.state.data.flags.guard_fate, films, left: game.story.people.filter((p) => p.id === 'guard').length, step: game.quests.step.id, lens: game.camera.camera.fov }; }); await shot('guard-after');
  check(run, 'guard', 'The King\'s guard are fought together, yield, and have a closing scene', fight.foes === 3 && yielded.ok && relief.ok && freed.r.ok && freed.fate === 'relieved' && freed.films.length === 1 && freed.films[0].captions === freed.films[0].all && freed.left === 0 && freed.step === 'u_king' && freed.lens === 0.95, JSON.stringify({ guard, fight, yielded, relief, freed }));

  const king = async (name, answers) => {
    await ev(async () => { pump.step = true; await D.walk(3000, -20, 172, 1); await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button')); await D.advance(0.4); }); await shot(`${name}-king`);
    const ajar = await ev(async (a) => { const r = await pump(() => game.state.has('door_ajar'), a); await D.advance(2.5); return r; }, answers); await shot(`${name}-door`);
    const graves = await ev(async (a) => { const r = await pump(() => game.world.chapter === 1 || game.player.x < 500, a); await D.advance(2.2); return r; }, answers); await shot(`${name}-graves`);
    const end = await ev(async (a) => { const r = await pump(() => !!document.querySelector('.menu.on.ending'), a); pump.step = false; return { r, text: document.querySelector('.menu.on.ending')?.innerText.replace(/\n+/g, ' | ') ?? '', x: game.player.x }; }, answers); await shot(`${name}-end`);
    const after = await ev(async () => { await click('Keep exploring'); await D.advance(0.6); return { mode: game.state.mode, step: game.quests.step?.id ?? null, complete: game.state.has('chapter_four_complete'), chapter: game.chapter, words: game.state.data.flags.king_words, king: game.story.people.some((p) => p.id === 'u_king') }; });
    return { ajar, graves, end, after };
  };
  await ev(() => { window.beforeKing = structuredClone(game.state.data); });
  const kept = await king('held', ['Take my hand']);
  check(run, 'end', 'The King is found at the door, the graves stir at Harrowmere, and the chapter ends back in the older city', kept.ajar.ok && kept.graves.ok && kept.end.r.ok && kept.end.text.includes('End of Chapter Four') && kept.end.x > 2900 && kept.after.complete && kept.after.chapter === 4 && kept.after.words === 'hand' && !kept.after.king, JSON.stringify(kept));

  // Up the stair to each earlier place, after the graves have stirred.
  const journeys = [];
  for (const [name, chapter] of [['Harrowmere', 1], ['Cairnhold', 2], ['Ostrey', 3]]) {
    const there = await ev(async ([name, chapter]) => { const out = {}; const i = D.find(game.chapter === 4 ? 'stair_up' : 'travel_on'); if (game.chapter === 4) out.w = await act('stair_up'); else out.w = await act('travel_on'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); out.menu = document.querySelector('.menu.on.travel')?.innerText.replace(/\n+/g, ' | '); out.r = await click(name); await pump(() => game.state.mode === 'explore', [], 60); await D.advance(1.5); Object.assign(out, { chapter: game.chapter, story: game.state.data.chapter, ally: !!game.story.ally, people: game.story.people.filter((p) => p.id.startsWith('v_')).map((p) => p.id), patrols: game.story.patrols.map((p) => p.def.id), road: !!D.find('travel_on') }); return out; }, [name, chapter]); await shot(`visit-${chapter}`);
    const talks = await ev(async () => { const out = {}; for (const id of [...new Set(game.story.people.filter((p) => p.id.startsWith('v_')).map((p) => p.id))]) { const p = game.story.people.find((q) => q.id === id); game.player.place(p.actor.x + Math.sin(p.actor.yaw ?? 0) * 1.4, p.actor.y, p.actor.z + Math.cos(p.actor.yaw ?? 0) * 1.4, 0); await D.advance(0.2); const before = D.log.length; out[id] = await meet(id, []); out[id] += ` ${D.log.length - before}`; await pump(() => game.state.mode === 'explore', [], 60); } return out; }); await shot(`visit-${chapter}-people`);
    journeys.push({ name, want: chapter, ...there, talks });
  }
  check(run, 'travel', 'Kael can go back to Harrowmere, Cairnhold and Ostrey, and the people there have something to say', journeys.every((j) => j.r === 'ok' && j.chapter === j.want && j.story === 4 && j.ally && j.people.length && j.road && Object.values(j.talks).every((t) => t.startsWith('ok') && !t.endsWith(' 0'))), JSON.stringify(journeys));
  const back = await ev(async () => { const w = await act('travel_on'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); const r = await click('Back to'); await pump(() => game.state.mode === 'explore', [], 60); await D.advance(1); return { w, r, chapter: game.chapter, visiting: game.state.data.visiting ?? null, x: game.player.x, taps: game.state.has('lamps_done') }; });
  check(run, 'back', 'The road leads back to the older city, which is as he left it', back.w === 'ok' && back.r === 'ok' && back.chapter === 4 && back.visiting === null && back.x > 2900 && back.taps, JSON.stringify(back));

  // The other way: alone, the letter kept, the captain cut down, and the truth told to the King.
  const alone = await ev(async () => { const d = structuredClone(window.atGuard); d.flags.with_idony = false; d.flags.u_choice = 'kept'; d.flags.cat_with = true; d.flags.cat_name = 'Biscuit'; game.begin(d); game.world.sync(true); await D.advance(1); films.length = 0; await D.walk(3000, -20, 136, 0.8); const r = await pump(() => game.state.mode === 'explore' && game.state.has('u_guard'), ['You let him go down there alone', 'You do not get']); return { r, ally: !!game.story.ally, fate: game.state.data.flags.guard_fate, films }; }); await shot('alone');
  const truth = await king('alone', ['She died, sire']);
  check(run, 'other', 'The other choices work too: alone, the letter kept, the captain cut down, and the truth told', alone.r.ok && !alone.ally && alone.fate === 'slain' && truth.after.complete && truth.after.words === 'truth' && truth.end.r.ok, JSON.stringify({ alone, truth }));

  const map = await ev(async () => { await D.press('KeyM'); return { open: game.mapUI.isOpen, title: document.querySelector('.map h1').innerText }; }); await shot('map'); await ev(() => D.press('KeyM'));
  await ev(() => game.save()); await g.context.close(); g = await open(run, profile);
  const again = await g.ev(async () => { const title = document.querySelector('.menu.on .sub').innerText, r = await click('Continue Chapter Four'); await D.advance(0.6); return { title, r, chapter: game.chapter, complete: game.state.has('chapter_four_complete'), mode: game.state.mode, other: !!game.saves.load(3) }; });
  check(run, 'save', 'The older city has its own map and its own save, which the main menu offers first', map.open && /Chapter Four/.test(again.title) && again.r === 'ok' && again.chapter === 4 && again.complete && again.mode === 'explore' && again.other, JSON.stringify({ map, again }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** Chapter Five as far as the second night: carrying Kael over, the camp, the finds, building at the gaps, a night, Wren, and the households. */
async function camp() {
  const run = 'camp', profile = mkdtempSync(join(tmpdir(), 'souls-')); let g = await open(run, profile); const { ev, shot } = g; await ev(builderHands); await ev(sceneHands);
  const own = await ev(async () => { game.startChapter(4, false); Object.assign(game.state.data.flags, { chapter_four_complete: true, u_opened: true, m_choice: 'accept', cat_fate: 'saved', cat_with: true, cat_name: 'Biscuit', ch3_bell: 'rung', corin_saved: true, with_idony: true }); game.state.data.gold = 83; game.save(); game.toMenu(); const r = [await chapter('Five'), await click('Bring my own Kael'), await click('Normal')]; await D.advance(1); const f = game.state.data.flags, out = { r, gold: game.state.data.gold, chapter: game.chapter, cat: f.cat_name, corin: f.corin_saved, x: game.player.x, old: !!game.saves.load(4)?.flags.chapter_four_complete }; game.toMenu(); return out; });
  check(run, 'carry', 'Kael comes to the camp with what he owns, his cat and his choices, and his old save stays', all(own.r) && own.gold === 83 && own.chapter === 5 && own.cat === 'Biscuit' && own.corin && own.x > 3900 && own.old, JSON.stringify(own));
  const start = await ev(async () => { const r = [await chapter('Five'), await click('Start with a ready-made Kael')]; if (document.querySelector('.menu.on').innerText.includes('Are you sure')) r.push(await click('Start again')); r.push(await click('Normal')); D.timing = 'perfect'; return { r, level: game.stats.level, step: game.quests.step.id }; });
  check(run, 'start', 'Chapter Five starts from the menu with a ready-made Kael', all(start.r) && start.level >= 10 && start.step === 'c_in', JSON.stringify(start));
  // The ready-made Kael does not know what became of Corin, so Wren will ask him.
  await ev(async () => { pump.step = true; await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button'), [], 60); await D.advance(1.2); }); await shot('opening');
  await ev(async () => { await pump(() => D.text().includes('Maren'), [], 100); await D.advance(1); }); await shot('maren');
  const opened = await ev(async () => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('c_arrived')); pump.step = false; await D.advance(1); return { r, step: game.quests.step.id, people: game.story.people.map((p) => p.id) }; }); await shot('arrived');
  check(run, 'opening', 'The chapter opens on the north road, and the people of Harrowmere are in the camp', opened.r.ok && opened.step === 'c_maren' && ['maren', 'hesper', 'tam', 'brannoc', 'wren'].every((p) => opened.people.includes(p)) && !opened.people.includes('corin'), JSON.stringify(opened));
  await ev(async () => { await go(4000, 0, 30, 1); await D.advance(1); }); await shot('camp');
  const met = await ev(async () => { const r = []; for (const id of ['maren', 'hesper', 'tam', 'brannoc']) r.push(await meet(id, [])); await D.advance(1); return { r, step: game.quests.step.id, ally: !!game.story.ally }; }); await shot('people');
  check(run, 'people', 'Maren, Hesper, Tam and Brannoc have something to say, and Dame Idony will fight beside Kael', all(met.r) && met.step === 'c_night_1' && met.ally, JSON.stringify(met));

  const houses = await ev(async () => { const r = []; for (const id of ['c_board', 'c_toll_book', 'c_toll_chest', 'c_inn_bar', 'c_inn_chest', 'c_well', 'c_healer_shelf', 'c_barn_chest']) r.push(await act(id)); return r; }); await shot('barn');
  const field = await ev(async () => { const r = []; for (const id of ['c_cairn', 'c_scarecrow', 'c_grave']) r.push(await act(id)); return r; }); await shot('field');
  const stone = await ev(async () => { const r = [await act('c_stone_look')]; game.inventory.add('timber', 20); game.player.place(3961, 0, -31.4, Math.PI); for (let i = 0; i < 2; i++) r.push(await put('ladder', 3961, -34, i, 2, [3961, 0, -30.5])); await D.press('KeyB'); const up = await climb(3961, 0, -33, Math.PI, (q) => q.y > 4.9 && q.z < -34.4); r.push(await act('c_stone_chest')); return { r, up }; }); await shot('stone');
  const worn = await ev(async () => { for (const id of ['wallwarden_harness', 'beacon_pommel', 'thorn_guard', 'landlord_flask']) if (game.inventory.has(id)) game.inventory.equip(id); await go(3990, 0, -24, 1); await D.advance(0.6); return game.state.data.equipment; }); await shot('worn');
  check(run, 'finds', 'The houses can be entered, the field searched, two ladders reach the Shepherd\'s Stone, and the new gear can be worn', all(houses) && all(field) && all(stone.r) && stone.up && ['wallwarden_harness', 'beacon_pommel', 'thorn_guard', 'landlord_flask'].every((i) => JSON.stringify(worn).includes(i)), JSON.stringify({ houses, field, stone, worn }));

  const built = await ev(async () => { const r = []; game.inventory.add('timber', 60); game.inventory.add('stone', 60); for (const x of [3997, 3999, 4001, 4003]) r.push(await put('barricade', x, -16, 0, 0, [x, 0, -13])); for (const x of [3997, 3999, 4001, 4003]) r.push(await put('stone_wall', x, -14, 0, 0, [x, 0, -11.4])); await D.press('KeyB'); await D.advance(0.5); return r; }); await shot('road-gap');
  const west = await ev(async () => { const r = []; for (const x of [3971, 3973, 3975, 3977]) r.push(await put('wall', x, -16, 0, 0, [x, 0, -13])); for (const x of [4023, 4025, 4027, 4029]) r.push(await put('fence', x, -16, 0, 0, [x, 0, -13])); await D.press('KeyB'); return r; }); await shot('orchard-gap');
  const sign = await ev(async () => { await go(4000, 0, -9.4, 1.4); await D.press('KeyE'); await D.advance(0.3); const text = D.text(); await D.talk(['Ask Brannoc', 'Leave it']); await D.advance(0.5); return { text, post: game.state.data.flags.post_brannoc, at: game.story.people.find((p) => p.id === 'brannoc').actor.z }; }); await shot('sign');
  check(run, 'build', 'Walls and barricades can be built across the gaps, the sign counts them, and Brannoc comes to stand there', all(built) && all(west) && /It holds 20\. Tam counts 8\. That will do/.test(sign.text) && sign.post === 'road' && Math.abs(sign.at + 12.4) < 0.1, JSON.stringify({ built, west, sign }));

  const dusk = await ev(async () => { const i = game.campLife.offers()[0]; await go(i.x, 0, i.z, 1.4); game.player.place(game.player.x, 0, game.player.z, Math.atan2(i.x - game.player.x, i.z - game.player.z)); await D.advance(0.1); await D.press('KeyE'); await D.advance(0.3); const text = D.text(); pump.step = true; pump.hold = true; await pump(() => D.text().includes('coughs'), ['The road gap'], 200); await D.advance(4); return text; }); await shot('dusk');
  const wave = await ev(async () => { await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button')); await D.advance(1.2); return { foes: game.stage.current.enemies.map((e) => e.def?.name ?? e.id ?? '?'), tired: game.stage.current.enemies.map((e) => e.health / e.maxHealth), ally: !!game.stage.current.ally }; }); await shot('wave');
  const morning = await ev(async () => { pump.hold = false; const r = await pump(() => !!document.querySelector('.paper-wrap.on') && D.text().includes('gap')); return { r, text: D.text() }; }); await shot('report');
  const after = await ev(async () => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('c_wave1')); pump.step = false; await D.advance(1); return { r, step: game.quests.step.id, pieces: game.build.plan.pieces.length, hurt: game.state.num('camp_hurt'), hour: game.state.data.sky.hour }; }); await shot('morning');
  check(run, 'night', 'The iron begins the first night. The dead come over the barricades tired, and in the morning there is a report', dusk.includes('Where will you make your stand') && wave.foes.length === 1 && wave.tired[0] < 0.8 && wave.ally && morning.r.ok && after.r.ok && after.step === 'c_wren' && after.hurt === 0 && after.pieces === 17, JSON.stringify({ wave, morning, after }));

  const wren = await ev(async () => { const w = await meet('wren', ['on his own feet']); await pump(() => game.state.mode === 'explore'); return { w, saved: game.state.has('corin_saved'), corin: game.story.people.some((p) => p.id === 'corin') }; }); await shot('wren');
  const corin = await ev(async () => { const w = await meet('corin', ['Beside me']); await D.advance(1); return { w, ally: game.story.ally?.id ?? !!game.story.ally, with: [game.state.has('with_corin'), game.state.has('with_idony')], idony: game.story.people.some((p) => p.id === 'idony') }; }); await shot('corin');
  check(run, 'wren', 'Wren asks what became of her father, he comes round the barn, and he can fight beside Kael instead of Idony', wren.w === 'ok' && wren.saved && wren.corin && corin.w === 'ok' && corin.with[0] && !corin.with[1] && corin.idony, JSON.stringify({ wren, corin }));

  const hints = await ev(async () => { await go(4000, 0, 31, 1.2); const said = [], think = game.hud.think.bind(game.hud); game.hud.think = (t, ...a) => { said.push(t); return think(t, ...a); }; for (let i = 0; i < 3; i++) { await D.press('KeyF'); await D.advance(2.7); } game.hud.think = think; return said; });
  const settled = await ev(async () => {
    const use = async (match) => { const o = game.campLife.offers().find((q) => match.test(q.prompt)); if (!o) return `no ${match}: ${game.campLife.offers().map((q) => q.prompt).join('/')}`; const w = await go(o.x, o.y, o.z, o.radius * 0.6); if (w !== 'arrived') return `${match}: ${w}`; game.player.place(game.player.x, 0, game.player.z, Math.atan2(o.x - game.player.x, o.z - game.player.z)); await D.advance(0.1); const p = document.querySelector('.prompt.on')?.innerText ?? ''; if (!match.test(p)) return `${match}: prompt was ${p}`; await D.press('KeyE'); await D.advance(0.2); return 'ok'; };
    // One bundle in the wrong place first, and then everything back on the cart from the pause menu.
    const wrong = [await use(/^.*Take .*bundle/), await use(/pitch beside the fire/)], moved = game.state.data.flags.c_pitches; game.pause(); wrong.push(await click('Start this puzzle again')); await D.advance(0.3); const undone = { wrong, moved, now: game.state.data.flags.c_pitches };
    const r = [], where = { Oakes: 'healer', Pardoe: 'well', Lisle: 'inn wall', Gannet: 'wood-stack', Tunny: 'the fire' };
    for (let n = 0; n < 5; n++) { r.push(await use(/^.*Take .*bundle/)); const name = Object.keys(where).find((k) => game.campLife.offers().some((o) => o.prompt.includes('Put') && o.prompt.includes(k))); r.push(name ? await use(new RegExp(`Give .*${name}.* pitch .*${where[name]}`)) : 'nothing in hand'); }
    await pump(() => game.state.mode === 'explore' && game.state.has('camp_settled'), [], 200); await D.advance(0.6); return { r, undone, done: game.state.has('camp_settled'), step: game.quests.step.id };
  }); await ev(async () => { await go(4000, 0, 36, 1.2); game.camera.yaw = Math.PI; await D.advance(1); }); await shot('settled');
  check(run, 'households', 'Three hints help, the puzzle can be started again, and the five households can be carried to their pitches until everybody sleeps', hints.length >= 3 && all(settled.undone.wrong) && settled.undone.moved !== settled.undone.now && settled.undone.now === '-1,-1,-1,-1,-1' && all(settled.r) && settled.done && settled.step === 'c_night_2', JSON.stringify({ hints, settled }));

  // The second night, with the mill gap left open on purpose: Kael has to go there as well.
  const second = await ev(async () => { const s = game.state; for (const p of [...game.build.plan.pieces]) if (p.x < 3980 && p.z > -20) game.build.breakDown([p]); game.save(); s.set('c_stand', 'road'); pump.step = true; game.story.run('wave'); const r = await pump(() => game.state.mode === 'explore' && s.has('c_wave2'), [], 3000); pump.step = false; await D.advance(1); return { r, hurt: s.num('camp_hurt'), step: game.quests.step.id }; }); await shot('second-morning');
  check(run, 'broken', 'A gap that does not hold is broken on the second night, and Kael has to fight there too', second.r.ok && second.hurt >= 1 && second.step === 'c_army', JSON.stringify(second));
  const riders = await ev(async () => { const q = game.story.patrols.find((p) => p.def.id === 'c_riders'); for (let i = 0; i < 8 && !game.state.has('c_riders_gone') && !game.state.has('beat_c_riders'); i++) { await D.walk(q.actors[0].x, 0, q.actors[0].z, 1.4); await pump(() => game.state.mode === 'explore', [], 300); } return { gone: game.state.has('c_riders_gone'), beat: game.state.has('beat_c_riders') }; });
  check(run, 'riders', 'The men who count tents can be stopped', riders.gone, JSON.stringify(riders));
  const map = await ev(async () => { await D.press('KeyM'); return { open: game.mapUI.isOpen, title: document.querySelector('.map h1').innerText }; }); await shot('map'); await ev(() => D.press('KeyM'));
  await ev(() => game.save()); await g.context.close(); g = await open(run, profile);
  const again = await g.ev(async () => { const title = document.querySelector('.menu.on .sub').innerText, r = await click('Continue Chapter Five'); await D.advance(0.6); return { title, r, chapter: game.chapter, step: game.quests.step.id, pieces: game.build.plan.pieces.length, settled: game.state.has('camp_settled'), corin: !!game.story.ally }; });
  check(run, 'save', 'The camp has its own map and save, with everything that was built', map.open && /Chapter Five/.test(again.title) && again.r === 'ok' && again.chapter === 5 && again.step === 'c_army' && again.pieces > 5 && again.settled && again.corin, JSON.stringify({ map, again }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** The end of Chapter Five: the dead let in and the Marshal spared, or the dead kept out and the Marshal slain. */
const dawn = () => lastNight('dawn', true), ashes = () => lastNight('ashes', false);
async function lastNight(run, kind) {
  const profile = mkdtempSync(join(tmpdir(), 'souls-')); let g = await open(run, profile); const { ev, shot } = g; await ev(sceneHands);
  await ev(async () => { game.startChapter(4, false); game.save(); game.startChapter(5, false); const d = structuredClone(game.state.data); for (const f of ['c_arrived', 'c_maren_met', 'c_hesper_met', 'c_tam_met', 'c_brannoc_met', 'c_wave1', 'c_wren_told', 'camp_settled', 'c_wave2', 'corin_saved', 'boy_home', 'with_corin', 'c_corin_met', 'taught_ring', 'taught_open', 'chapter_four_complete']) d.flags[f] = true; Object.assign(d.flags, { m_choice: 'refuse', cat_fate: 'saved', cat_with: true, cat_name: 'Biscuit', ch3_bell: 'silent', post_brannoc: 'west', with_idony: false, u_opened: true }); game.begin(d); D.timing = 'perfect'; for (const id of ['wallwarden_harness', 'beacon_pommel', 'thorn_guard']) { game.inventory.add(id); game.inventory.equip(id); } game.inventory.add('potion', 5); game.player.place(4000, 0, 0, Math.PI); game.world.sync(true); await D.advance(1); window.atArmy = structuredClone(game.state.data);
    window.films = []; let request = null, said = null; const play = game.cinema.update.bind(game.cinema); game.cinema.update = (dt) => { play(dt); const now = game.cinema.showing; if (!now || now.ending) return; if (now.request !== request) { request = now.request; films.push({ time: 0, seconds: request.film.seconds, captions: 0, all: request.film.captions.length }); } const f = films.at(-1); f.time = now.time; const c = document.querySelector('.cinema.speaking .film-words')?.innerText; if (c && c !== said) f.captions++; said = c; }; });
  const play = async (name, dead, fate) => {
    await ev(async () => { pump.step = true; pump.hold = true; await D.walk(4000, 0, -11, 1); await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button')); await D.advance(3); }); await shot(`${name}-army`);
    const choice = await ev(async (dead) => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('camp_dead'), dead); await D.advance(1); return { r, dead: game.state.data.flags.camp_dead, step: game.quests.step.id, leader: game.story.people.find((p) => p.id === 'leader')?.name, ranks: game.story.people.filter((p) => p.id.startsWith('rank')).length }; }, dead); await shot(`${name}-choice`);
    const night = await ev(async () => { game.state.set('c_stand', 'road'); game.story.run('wave'); await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button')); await D.advance(1.2); return { foes: game.stage.current.enemies.map((e) => e.def?.name ?? e.id ?? '?') }; }); await shot(`${name}-night`);
    const morning = await ev(async () => { pump.hold = false; const r = await pump(() => game.state.mode === 'explore' && game.state.has('c_wave3'), [], 4000); await D.advance(1); return { r, step: game.quests.step.id }; }); await shot(`${name}-morning`);
    const torches = await ev(async () => { pump.hold = true; const w = await go(4000, 0, 38, 1.2); await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button')); await D.advance(1); return w; }); await shot(`${name}-marshal`);
    const flames = await ev(async () => { await pump(() => D.text().includes('tent') || game.state.mode === 'combat'); await D.advance(2.8); return D.text().slice(0, 90); }); await shot(`${name}-fire`);
    const fight = await ev(async () => { await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button')); await D.advance(1.3); const c = game.stage.current; return { who: c.enemies[0].def?.name, status: c.rule.status(c), ally: !!c.ally, acts: c.actions().map((a) => a.id) }; }); await shot(`${name}-boss`);
    const yields = await ev(async () => { pump.hold = false; const r = await pump(() => game.state.mode === 'dialogue' && /yield/i.test(D.text()), [], 3000); await D.advance(1); return r; }); await shot(`${name}-yield`);
    const film = await ev(async (fate) => { films.length = 0; return pump(() => game.cinema.playing && films.length && films.at(-1).time > 8, fate); }, fate); await shot(`${name}-film`);
    const orders = await ev(async (fate) => { const r = await pump(() => !!document.querySelector('.paper-wrap.on'), fate); await D.advance(0.5); return { r, text: D.text().slice(0, 200), films: structuredClone(films) }; }, fate); await shot(`${name}-orders`);
    const end = await ev(async () => { const r = await pump(() => !!document.querySelector('.menu.on.ending')); pump.step = false; return { r, text: document.querySelector('.menu.on.ending')?.innerText.replace(/\n+/g, ' | ') ?? '' }; }); await shot(`${name}-end`);
    const after = await ev(async () => { await click('Keep exploring'); await D.advance(1); const f = game.state.data.flags; return { mode: game.state.mode, complete: !!f.chapter_five_complete, fate: f.marshal_fate, coyle: game.story.people.some((p) => p.id === 'coyle'), step: game.quests.step.id, orders: game.inventory.has('marshal_orders'), lens: game.camera.camera.fov }; }); await shot(`${name}-after`);
    return { choice, night, morning, torches, flames, fight, yields, film, orders, end, after };
  };
  const good = (r, dead, fate) => r.choice.r.ok && r.choice.dead === dead && r.choice.step === 'c_night_3' && r.choice.leader && r.choice.ranks > 0 && r.morning.r.ok && r.morning.step === 'c_dawn' && r.fight.acts.length > 0 && r.fight.ally && r.yields.ok && r.film.ok && r.orders.r.ok && r.orders.films.length === 1 && r.orders.films[0].captions === r.orders.films[0].all && r.end.text.includes('End of Chapter Five') && r.after.mode === 'explore' && r.after.complete && r.after.fate === fate && r.after.orders && r.after.coyle === (fate === 'spared') && r.after.lens === 0.95;
  if (kind) {
    const spared = await play('in', ['Open the gaps'], ['Get up']);
    check(run, 'in', 'The dead are let in, the last night is held, the Marshal is beaten and spared, and his orders are read', good(spared, 'in', 'spared'), JSON.stringify(spared));

    const talks = await ev(async () => { const out = {}; for (const id of ['maren', 'hesper', 'tam', 'brannoc', 'wren', 'baker', 'boy', 'leader', 'coyle', 'idony']) { const n = D.log.length; out[id] = `${await meet(id, [])} ${D.log.length - n}`; await pump(() => game.state.mode === 'explore', [], 60); } return out; });
    check(run, 'talks', 'Everybody has something to say afterwards', Object.values(talks).every((t) => t.startsWith('ok') && !t.endsWith(' 0')), JSON.stringify(talks));
    const travel = await ev(async () => { const w = await act('c_road_north'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); const menu = document.querySelector('.menu.on.travel')?.innerText.replace(/\n+/g, ' | '), r = await click('Ostrey'); await pump(() => game.state.mode === 'explore', [], 60); await D.advance(1); const there = game.chapter; const w2 = await act('travel_on'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); const b = await click('Back to'); await pump(() => game.state.mode === 'explore', [], 60); await D.advance(1); return { w, menu, r, there, w2, b, back: game.chapter, complete: game.state.has('chapter_five_complete') }; });
    check(run, 'travel', 'The north road leads to earlier places and back', travel.w === 'ok' && travel.r === 'ok' && travel.there === 3 && travel.w2 === 'ok' && travel.b === 'ok' && travel.back === 5 && travel.complete, JSON.stringify(travel));
  } else {
    await ev(async () => { const d = structuredClone(atArmy); Object.assign(d.flags, { m_choice: 'accept', with_corin: false, corin_saved: false, corin_lost: true, with_idony: true, u_opened: true, camp_settled: true }); game.begin(d); game.world.sync(true); await D.advance(1); });
    const slain = await play('out', ['Not inside'], ['There were children']);
    check(run, 'out', 'The dead are kept outside, and the Marshal is slain, with his own closing scene', good(slain, 'out', 'slain'), JSON.stringify(slain));
  }
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** Chapter Six from the boat to the red door: the island, the wax, the desk, every room, the letters, the strip and the wheels. */
async function island() {
  const run = 'island', profile = mkdtempSync(join(tmpdir(), 'souls-')); let g = await open(run, profile); const { ev, shot } = g; await ev(sceneHands); await ev(archiveHands);
  const menu = await ev(async () => { for (const c of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) { game.startChapter(Math.max(c, 2), false); game.state.data.chapter = c; game.save(); } game.toMenu(); const names = () => [...document.querySelectorAll('.menu.on button')].map((b) => b.innerText), first = names(), r = [await click('Chapters')], list = names(); r.push(await click('Chapter Three')); const three = names(); r.push(await click('Go on where I left off')); await D.advance(1); const at = game.chapter; game.toMenu(); localStorage.clear(); game.toMenu(); return { first, r, list, three, at }; }); 
  check(run, 'menu', 'With a saved game in every chapter the first page is still short, and an earlier chapter can be gone on with', menu.first.length <= 7 && menu.first[0] === 'Continue Chapter Ten' && all(menu.r) && menu.list.length === 11 && menu.three.includes('Go on where I left off') && menu.at === 3, JSON.stringify(menu));
  const own = await ev(async () => { game.startChapter(5, false); Object.assign(game.state.data.flags, { chapter_five_complete: true, camp_dead: 'in', marshal_fate: 'spared', u_opened: true, cat_fate: 'saved', cat_with: true, cat_name: 'Biscuit', corin_saved: true, with_corin: true, with_idony: false }); game.state.data.gold = 77; game.save(); game.toMenu(); const r = [await chapter('Six'), await click('Bring my own Kael'), await click('Normal')]; await D.advance(1); D.timing = 'perfect'; const f = game.state.data.flags; return { r, gold: game.state.data.gold, chapter: game.chapter, cat: f.cat_name, x: game.player.x, old: !!game.saves.load(5)?.flags.chapter_five_complete }; });
  check(run, 'carry', 'Kael comes to Greywater with what he owns, his cat and his choices, and his old save stays', all(own.r) && own.gold === 77 && own.chapter === 6 && own.cat === 'Biscuit' && own.x > 4900 && own.old, JSON.stringify(own));
  await ev(async () => { pump.step = true; await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button'), [], 60); await D.advance(1.2); }); await shot('opening');
  const opened = await ev(async () => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('gw_arrived')); pump.step = false; await D.advance(1); return { r, step: game.quests.step.id, people: game.story.people.map((p) => p.id), ally: !!game.story.ally }; }); await shot('landing');
  check(run, 'opening', 'The chapter opens on the landing stage, with Hesper by her boat and one ally beside Kael', opened.r.ok && opened.step === 'gw_gate' && opened.people.includes('gw_hesper') && opened.people.includes('idony') && opened.ally, JSON.stringify(opened));

  const island = await ev(async () => { await go(5000, 0, -27, 1); const r = []; for (const id of ['gw_boat_chest', 'gw_boat_slate', 'gw_wreck']) r.push(await act(id)); return { r, seen: game.state.has('gw_drowned_seen'), beat: game.state.has('beat_gw_shingle') }; }); await shot('west-shore');
  await ev(() => go(5024, 0, -14, 1)); await shot('light');
  const light = await ev(async () => { const r = [await act('gw_light_chest'), await act('gw_light_door')]; await D.advance(1); return { r, lit: game.state.has('gw_light_lit'), men: game.story.patrols.some((p) => p.def.id === 'gw_shingle') }; }); await shot('light-lit');
  const keeper = await ev(async () => { const r = []; for (const id of ['gw_keeper_table', 'gw_keeper_chest', 'gw_keeper_shelf']) r.push(await act(id)); return r; }); await shot('keeper');
  check(run, 'island', 'The boathouse, the wreck, the old light and the house can be searched, and the light can be lit', all(island.r) && island.seen && all(light.r) && light.lit && !light.men && all(keeper), JSON.stringify({ island, light, keeper }));

  await ev(() => go(5001, 0, 24, 1)); await shot('gatehouse');
  const pell = await ev(async () => { const r = [await meet('gw_pell', ['I will see to the wax']), await act('gw_door'), await act('gw_wax_wall')]; await D.advance(0.3); return { r, step: game.quests.step.id }; }); await shot('wax-house');
  const wax = await ev(async () => {
    const pours = async (list) => { const i = D.find('gw_vat'); await go(...i.at, 1.1); game.player.place(game.player.x, 0, game.player.z, Math.atan2(i.at[0] - game.player.x, i.at[2] - game.player.z)); await D.advance(0.1); await D.press('KeyE'); await D.advance(0.3); const text = D.text(); for (const t of list) { await D.real(130); const b = [...document.querySelectorAll('.dialogue.on .choices button')].find((q) => q.innerText.includes(t)); if (!b) return `no choice ${t}: ${D.text()}`; b.click(); await D.real(0); await D.advance(0.3); } await D.talk(['Leave it']); return text; };
    const first = await pours(['Fill the large', 'Leave it']), was = game.state.data.flags.gw_wax_at, hints = await listen(3); game.pause(); const again = await click('Start this puzzle again'); await D.advance(0.3); const now = game.state.data.flags.gw_wax_at;
    const done = await pours(['Fill the large', 'large one into the small', 'Tip the small', 'large one into the small', 'Fill the large', 'large one into the small', 'Pour it into the mould']); return { first, was, hints, again, now, done, sealed: game.state.has('gw_sealed') };
  });
  check(run, 'wax', 'Pell explains, the wax can be begun again, three hints help, and four measures make a seal', all(pell.r) && pell.step === 'gw_wax' && wax.was === '5,0' && wax.again === 'ok' && wax.now === '0,0' && wax.hints.length >= 3 && wax.sealed, JSON.stringify({ pell, wax }));

  const down = await ev(async () => { const w = await act('gw_enter'); await pump(() => game.state.mode === 'explore' && game.player.y < -10, [], 200); await D.advance(1); return { w, y: game.player.y, step: game.quests.step.id, cat: game.cityLife.cat?.y }; }); await shot('foot');
  const desk = await ev(async () => { const i = D.find('gw_ring'); await go(...i.at, 1); await D.press('KeyE'); pump.step = true; await pump(() => D.text().includes('without milk'), [], 100); await D.advance(1); return D.text(); }); await shot('desk');
  const met = await ev(async () => { await pump(() => game.state.mode === 'explore' && game.state.has('gw_met'), ['What do you know', 'Where should I begin'], 300); pump.step = false; await D.advance(0.5); const r = []; for (const id of ['gw_visitors', 'gw_lodge_chest', 'gw_stamps']) r.push(await act(id)); const w = await meet('gw_pell', ['Stamp the ledger']); return { r, w, form: game.state.has('gw_form_done'), step: game.quests.step.id }; }); await shot('lodge');
  check(run, 'desk', 'The request opens the door, the bell brings the Archivist, and Pell gets his signature', down.w === 'ok' && down.y < -13 && down.step === 'gw_bell' && desk.includes('without milk') && all(met.r) && met.w === 'ok' && met.form && met.step === 'gw_orders', JSON.stringify({ down, desk, met }));

  await ev(() => D.press('KeyM')); await shot('map-archive'); await ev(() => D.press('KeyM'));
  await ev(() => game.save()); await g.context.close(); g = await open(run, profile);
  const again = await g.ev(async () => { const r = await click('Continue Chapter Six'); await D.advance(0.6); return { r, chapter: game.chapter, step: game.quests.step.id, lit: game.state.has('gw_light_lit'), ally: !!game.story.ally }; });
  check(run, 'save', 'The chapter has its own save', again.r === 'ok' && again.chapter === 6 && again.step === 'gw_orders' && again.lit && again.ally, JSON.stringify(again));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** Inside the rock: every room, the letters, the strip and the wheels, and the new gear. */
async function archive() {
  const run = 'archive', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g; await ev(sceneHands); await ev(archiveHands);
  await ev(async () => { game.startChapter(6, false); const d = structuredClone(game.state.data); for (const f of ['gw_arrived', 'gw_pell_met', 'gw_sealed', 'gw_in', 'gw_met', 'gw_form_done', 'taught_ring', 'taught_open']) d.flags[f] = true; game.begin(d); D.timing = 'perfect'; game.player.place(5000, -14, 113, 0); game.world.sync(true); await D.advance(1); });
  await ev(() => go(5000, -14, 126, 1)); await shot('reading');
  const names = await ev(async () => { const r = []; for (const id of ['gw_book_left', 'gw_names_book', 'gw_names_chest']) r.push(await act(id)); return r; }); await shot('names');
  const copy = await ev(async () => { const r = []; for (const id of ['gw_copy_desk', 'gw_copy_chest']) r.push(await act(id)); return r; }); await shot('copyists');
  const orders = await ev(async () => { const r = []; for (const id of ['gw_orders_chest', 'gw_orders_note']) r.push(await act(id)); await go(5030, -14, 131, 1); game.camera.yaw = 0; await D.advance(0.4); return r; }); await shot('orders');
  const letters = await ev(async () => {
    const hints = await listen(3), r = [await offer(/Take down/, 0), await offer(/Hang it/, 1)], moved = game.state.data.flags.gw_letters_at; game.pause(); r.push(await click('Start this puzzle again')); await D.advance(0.2); const undone = game.state.data.flags.gw_letters_at;
    for (let want = 0; want < 5; want++) { const at = (game.state.data.flags.gw_letters_at ?? '2,4,0,3,1').split(',').map(Number), from = at.indexOf(want); if (from === want) continue; r.push(await offer(/Take down/, from)); await D.advance(0.3); r.push(await offer(/Hang it/, want)); }
    await pump(() => game.state.mode === 'explore' && game.state.has('gw_orders_done'), [], 200); return { hints, r, moved, undone, done: game.state.has('gw_orders_done'), step: game.quests.step.id };
  }); await shot('letters');
  check(run, 'letters', 'Every room can be searched. The letters can be begun again, and hung in the order in which they were sealed', all(names) && all(copy) && all(orders) && letters.hints.length >= 3 && all(letters.r) && letters.moved !== letters.undone && letters.done && letters.step === 'gw_cut', JSON.stringify({ names, copy, orders, letters }));

  const strip = await ev(async () => { const w = await act('gw_knives'); await pump(() => game.state.mode === 'explore' && game.state.has('gw_strip'), [], 100); return { w, step: game.quests.step.id }; }); await shot('corrections');
  await ev(async () => { await go(4996, -14, 146, 0.8); game.camera.yaw = 0; await D.advance(0.5); }); await shot('wheels');
  const wheels = await ev(async () => {
    const hints = await listen(3), r = [await offer(/Turn the wheel/, 0)]; const moved = game.state.data.flags.gw_wheels_at; game.pause(); r.push(await click('Start this puzzle again')); await D.advance(0.2); const undone = game.state.data.flags.gw_wheels_at;
    for (const [i, turns] of [[0, 3], [1, 4], [2, 2]]) for (let n = 0; n < turns; n++) r.push(await offer(/Turn the wheel/, i)); await pump(() => game.state.mode === 'explore' && game.state.has('gw_red_open'), [], 200); await D.advance(1.5); return { hints, r, moved, undone, open: game.state.has('gw_red_open'), step: game.quests.step.id };
  }); await shot('red-door');
  check(run, 'wheels', 'The strip leads to the three wheels, and three true answers open the red door', strip.w === 'ok' && strip.step === 'gw_wheels' && wheels.hints.length >= 3 && all(wheels.r) && wheels.moved === '1,0,0' && wheels.undone === '0,0,0' && wheels.open && wheels.step === 'gw_red', JSON.stringify({ strip, wheels }));

  const worn = await ev(async () => { for (const id of ['sealbearer_harness', 'lens_pommel', 'quill_guard', 'readers_ring']) { if (id === 'lens_pommel') game.inventory.add(id); if (game.inventory.has(id)) game.inventory.equip(id); } await D.advance(0.6); game.camera.yaw = Math.PI; await D.advance(0.3); return game.state.data.equipment; }); await shot('worn');
  const map = await ev(async () => { await D.press('KeyM'); return { open: game.mapUI.isOpen, title: document.querySelector('.map h1').innerText }; }); await shot('map-archive'); await ev(() => D.press('KeyM'));
  const up = await ev(async () => { const w = await act('gw_leave'); await pump(() => game.state.mode === 'explore' && game.player.y > -1, [], 200); await D.advance(1); return { w, y: game.player.y }; }); await ev(() => D.press('KeyM')); await shot('map-island'); await ev(() => D.press('KeyM'));
  check(run, 'gear', 'The new gear can be worn, both maps open, and the stair leads up again', ['sealbearer_harness', 'lens_pommel', 'quill_guard', 'readers_ring'].every((i) => JSON.stringify(worn).includes(i)) && map.open && up.w === 'ok' && up.y > -1, JSON.stringify({ worn, map, up }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}

/** The end of Chapter Six: the Archivist spared and the truth sent out, or the Archivist slain and the truth held back. */
const ink = () => redRoom('ink', true), wax = () => redRoom('wax', false);
async function redRoom(run, kind) {
  const profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g; await ev(sceneHands); await ev(archiveHands); await ev(filmWatch);
  const fate = kind ? 'spared' : 'slain', truth = kind ? 'published' : 'held', left = kind ? 'solara' : 'umbra', answers = kind ? ['Get up', 'Pick up the pen'] : ['filed it under H', 'Shut the box'];
  await ev(async (kind) => {
    game.startChapter(5, false); game.save(); game.startChapter(6, false); const d = structuredClone(game.state.data); for (const f of ['gw_arrived', 'gw_pell_met', 'gw_sealed', 'gw_in', 'gw_met', 'gw_orders_done', 'gw_strip', 'gw_red_open', 'gw_form_done', 'u_opened', 'corin_saved', 'taught_ring', 'taught_open', 'chapter_five_complete']) d.flags[f] = true;
    Object.assign(d.flags, { cat_fate: 'saved', cat_with: true, cat_name: 'Biscuit', gw_letters_at: '0,1,2,3,4', gw_wheels_at: '3,4,2', with_idony: kind, with_corin: !kind, u_choice: kind ? 'told' : 'kept', camp_dead: kind ? 'out' : 'in', ch3_bell: kind ? 'silent' : 'rung', guard_fate: kind ? 'slain' : 'relieved' });
    game.begin(d); D.timing = 'perfect'; for (const id of ['sealbearer_harness', 'lens_pommel', 'quill_guard']) { game.inventory.add(id); game.inventory.equip(id); } game.inventory.add('potion', 5); game.player.place(5000, -14, 146, 0); game.world.sync(true); await D.advance(1);
  }, kind);
  await ev(async () => { pump.step = true; pump.hold = true; await D.walk(5000, -14, 158, 1); await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button')); await D.advance(2); }); await shot('red-room');
  await ev(async () => { await pump(() => D.text().includes('pieces') || game.state.mode === 'combat'); await D.advance(1); }); await shot('archivist');
  const fight = await ev(async () => { await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button')); await D.advance(1.3); const c = game.stage.current; return { who: c.enemies[0].def?.name, status: c.rule.status(c), ally: !!c.ally, acts: c.actions().map((a) => a.id) }; }); await shot('boss');
  await ev(async () => { document.querySelector('.combat .actions button[data-action="attack"]').click(); for (let i = 0; i < 200 && !document.querySelector('.combat.on .actions:not(.waiting) button'); i++) { await D.advance(0.05); if (i === 24) window.midway = true; } }); await shot('boss-page');
  const yields = await ev(async () => { pump.hold = false; const r = await pump(() => game.state.mode === 'dialogue' && /yield/i.test(D.text()), [], 3000); await D.advance(1); return r; }); await shot('yield');
  const early = await ev(async (a) => { films.length = 0; return pump(() => game.cinema.playing && films.length && films.at(-1).time > 5, a); }, answers); await shot('film-1');
  const film = await ev(async (a) => pump(() => game.cinema.playing && films.length && films.at(-1).time > 11, a), answers); await shot('film-2');
  const won = await ev(async (a) => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('archivist_fate'), a); pump.step = false; await D.advance(1); return { r, films: structuredClone(films), step: game.quests.step.id, both: game.souls ? undefined : 0, people: game.story.people.map((p) => p.id) }; }, answers); await shot('after-fight');
  check(run, 'boss', `The Archivist reads what Kael does, is beaten, and is ${fate}, with her own closing scene`, fight.acts.includes('tell') && fight.ally && yields.ok && early.ok && film.ok && won.r.ok && won.films.length === 1 && won.films[0].captions === won.films[0].all && won.step === 'gw_shelf', JSON.stringify({ fight, yields, won }));

  const file = await ev(async () => { const chest = await act('gw_closed_chest'), i = D.find('gw_box'); const w = await go(...i.at, 1.1); game.player.place(game.player.x, -14, game.player.z, 0); await D.advance(0.1); await D.press('KeyE'); pump.step = true; await pump(() => !!document.querySelector('.paper-wrap.on'), [], 200); await D.advance(0.6); return { chest, w, text: D.text().slice(0, 160) }; }); await shot('file');
  const talk = await ev(async (a) => { const r = await pump(() => game.state.has('truth_out') && game.state.mode === 'dialogue', a); await pump(() => /You like it when|not the same/.test(D.text()), a, 200); await D.advance(1); return r; }, answers); await shot('quarrel');
  const goes = await ev(async (a) => { const r = await pump(() => game.story.people.some((p) => p.id === 'gw_shade'), a, 400); await D.advance(1.6); return { r, left: game.state.data.flags.sword_left }; }, answers); await shot('goes');
  const end = await ev(async (a) => { await pump(() => game.player.y > -1, a, 400); await D.advance(1); const on = D.text(); const r = await pump(() => !!document.querySelector('.menu.on.ending'), a); pump.step = false; return { r, on, text: document.querySelector('.menu.on.ending')?.innerText.replace(/\n+/g, ' | ') ?? '' }; }, answers); await shot('end');
  const after = await ev(async () => { await click('Keep exploring'); await D.advance(1); const s = game.state, f = s.data.flags; return { mode: s.mode, at: D.pos(), complete: !!f.chapter_six_complete, truth: f.truth_out, fate: f.archivist_fate, left: f.sword_left, gear: s.data.equipment, bag: ['solara', 'umbra', 'still_sword'].filter((i) => game.inventory.has(i)), powers: ['solara_whisper', 'umbra_whisper', 'solara_heal', 'umbra_strike'].filter((a) => game.souls?.canUse?.(a)), heir: game.inventory.has('kael_file'), fov: game.camera.camera.fov }; }); await shot('after');
  check(run, 'truth', `The file is read, the truth is ${truth}, and ${left === 'solara' ? 'Solara' : 'Umbra'} goes`, file.chest === 'ok' && file.w === 'arrived' && file.text.length > 20 && talk.ok && goes.r.ok && goes.left === left && end.r.ok && end.text.includes('End of Chapter Six') && after.mode === 'explore' && after.complete && after.truth === truth && after.fate === fate && after.left === left && after.heir && after.fov === 0.95, JSON.stringify({ file, talk, goes, end, after }));

  const talks = await ev(async () => { const out = {}; for (const id of ['gw_hesper', 'idony', 'corin']) { if (!game.story.people.some((p) => p.id === id)) continue; const n = D.log.length; out[id] = `${await meet(id, [])} ${D.log.length - n}`; await pump(() => game.state.mode === 'explore', [], 60); } return out; });
  const travel = await ev(async () => { await go(5000, 0, -28, 1); const w = await act('gw_boat'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); const menu = document.querySelector('.menu.on.travel')?.innerText.replace(/\n+/g, ' | '), name = [...document.querySelectorAll('.menu.on.travel button')].map((b) => b.innerText).find((t) => /camp/i.test(t)), r = await click(name ?? 'camp'); await pump(() => game.state.mode === 'explore', [], 60); await D.advance(1); return { w, menu, r, there: game.chapter, people: game.story.people.map((p) => p.id) }; }); await shot('camp-again');
  const back = await ev(async () => { const m = await meet(game.story.people.find((p) => p.talk)?.id, []); await pump(() => game.state.mode === 'explore', [], 60); const w = await act('travel_on'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); const b = await click('Back to'); await pump(() => game.state.mode === 'explore', [], 60); await D.advance(1); return { m, w, b, chapter: game.chapter, complete: game.state.has('chapter_six_complete') }; });
  check(run, 'travel', 'People have something to say afterwards, and the boat leads to the camp and back', Object.values(talks).length > 1 && Object.values(talks).every((t) => t.startsWith('ok') && !t.endsWith(' 0')) && travel.w === 'ok' && travel.there === 5 && back.m === 'ok' && back.w === 'ok' && back.b === 'ok' && back.chapter === 6 && back.complete, JSON.stringify({ talks, travel, back }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}
/** Chapter Seven, from the end of the drove road to the First Cut, on foot. `kind`: Solara has gone; otherwise Umbra has. */
async function moor(run, kind) {
  const profile = mkdtempSync(join(tmpdir(), 'souls-')); let g = await open(run, profile); const { ev, shot } = g; await ev(sceneHands); await ev(archiveHands); await ev(moorHands);
  const left = kind ? 'solara' : 'umbra', mate = kind ? 'Umbra' : 'Solara';
  const own = await ev(async (left) => { game.startChapter(6, false); const d = game.state.data; Object.assign(d.flags, { chapter_six_complete: true, truth_out: 'held', archivist_fate: 'slain', sword_left: left, cat_fate: 'saved', cat_with: true, cat_name: 'Biscuit' }); d.gold = 66; game.save(); game.toMenu(); await chapter('Seven'); await D.advance(0.3); return [...document.querySelectorAll('.menu.on button')].map((b) => b.innerText); }, left); await shot('menu');
  const carried = await ev(async () => { const r = [await click('Bring my own Kael'), await click('Normal')]; await D.advance(1); const f = game.state.data.flags; return { r, gold: game.state.data.gold, chapter: game.chapter, cat: f.cat_name, left: f.sword_left, x: game.player.x, old: !!game.saves.load(6)?.flags.chapter_six_complete }; });
  check(run, 'carry', 'Kael comes to the moor with what he owns, his cat and one sword, and his old save stays', all(carried.r) && carried.gold === 66 && carried.chapter === 7 && carried.cat === 'Biscuit' && carried.left === left && carried.x > 5900 && carried.old, JSON.stringify({ own, carried }));
  const start = await ev(async (left) => {
    game.startChapter(6, false); game.save(); game.startChapter(7, false); const d = structuredClone(game.state.data), kit = d.equipment, other = left === 'solara' ? 'umbra' : 'solara';
    // The ready-made Kael has lost one of the two. This run may need the other.
    d.flags.sword_left = left; d.inventory[other] = 1; delete d.inventory[left]; d.inventory.still_sword = 1; kit.mainHand = left === 'umbra' ? 'still_sword' : 'umbra'; kit.offHand = left === 'solara' ? 'still_sword' : 'solara';
    Object.assign(d.flags, { cat_fate: 'saved', cat_with: true, cat_name: 'Biscuit' }); game.begin(d); D.timing = 'perfect'; await D.advance(1);
    pump.step = true; const r = await pump(() => game.state.has('mq_arrived') && game.state.mode === 'explore'); pump.step = false; return { r, said: D.log.length, step: game.quests.step.id, chapter: game.chapter, people: game.story.people.map((p) => p.id), powers: game.kael ? 'ok' : '' };
  }, left); await shot('road');
  check(run, 'arrive', `Chapter Seven begins on the drove road, with only ${mate}`, start.r.ok && start.chapter === 7 && start.step === 'mq_ask' && start.people.includes('mq_gran'), JSON.stringify(start));

  const south = await ev(async () => { const out = []; for (const id of ['mq_bothy_chest', 'mq_bothy_wall']) out.push(await act(id)); out.push(await meet('mq_gran', [])); await pump(() => game.state.mode === 'explore', [], 60); out.push(await meet('mq_hesper', [])); for (const id of ['mq_fold', 'mq_peat_chest', 'mq_peat_wall', 'mq_stone']) out.push(await act(id)); return { out, step: game.quests.step.id, gift: game.state.has('mq_gift_warm') }; }); await shot('moss');
  check(run, 'south', 'Everything south of the Moss can be reached and used, and Gran says which way she went', all(south.out) && south.step === 'mq_over' && south.gift, JSON.stringify(south));

  const bog = await ev(async () => {
    const bank = -9.4, first = MOSSWAY[0], wrong = (first.col + 1) % 5; game.player.place(tussock({ col: wrong, row: 0 }).x, 0, bank, 0); await D.advance(0.2); const at = tussock({ col: wrong, row: 0 }); await D.walk(at.x, 0, at.z, 0.3); await pump(() => game.state.mode === 'explore' && game.player.z < -8, [], 120);
    const sank = game.player.z < -8, again = game.again.isLost('moss'), hints = await listen(3); let n = 0; for (const c of MOSSWAY) { const t = tussock(c), w = await D.walk(t.x, 0, t.z, 0.35); if (w === 'arrived') n++; else return { sank, hints, n, w, at: D.pos() }; }
    await D.walk(game.player.x, 0, 8, 0.5); await D.advance(0.3); return { sank, again, hints, n, crossed: game.state.has('mq_crossed'), step: game.quests.step.id };
  }); await shot('over-the-moss');
  check(run, 'moss', 'A wrong tussock puts him back on the bank, the swords give hints, and the right way holds', bog.sank && bog.crossed && bog.step === 'mq_pans' && new Set(bog.hints).size > 1 && bog.hints.every((h) => h.startsWith(mate)), JSON.stringify(bog));

  const north = await ev(async () => { const out = []; for (const id of ['mq_sisters', 'mq_way_chest', 'mq_tally', 'mq_way_book', 'mq_mate']) { out.push(await act(id)); await pump(() => game.state.mode === 'explore', [], 200); } return { out, gift: game.state.has('mq_gift_mate'), stick: game.state.has('mq_stick') }; }); await shot('sisters');
  const drovers = await ev(async () => { const p = game.story.patrols.find((q) => q.def.id === 'mq_drovers'); if (!p) return 'no patrol'; return { there: p.actors.length, at: [p.actors[0].x, p.actors[0].z].map(Math.round) }; });
  check(run, 'north', 'Everything on the high moor can be reached, and the one who stayed has something to say', all(north.out) && north.gift && north.stick, JSON.stringify({ north, drovers }));

  const gate = await ev(async () => {
    await act('mq_plate'); const shut = await D.walk(6000, 0, 52, 1), hints = await listen(2), moved = await weights(2, 1); const lost = !!game.moorLife.restart; game.moorLife.restart?.(); await D.advance(0.2);
    const done = []; for (const [i, n] of [[0, 1], [1, 1], [2, 2]]) done.push(await weights(i, n)); await pump(() => game.state.mode === 'explore' && game.state.has('mq_gate_open'), [], 200); await D.advance(3); const through = await go(6000, 0, 58, 1.2); return { shut, hints, moved, lost, done, through, step: game.quests.step.id };
  }); await shot('quarry');
  check(run, 'gate', 'The balance can be set level, begun again, and then the gate lets him through', gate.shut !== 'arrived' && gate.moved === 'ok' && gate.lost && all(gate.done) && gate.through === 'arrived' && gate.step === 'mq_ask_smith', JSON.stringify(gate));

  const quarry = await ev(async (left) => { const out = []; for (const id of [left === 'umbra' ? 'mq_boots' : 'mq_ribbon', 'mq_smith_chest']) out.push(await act(id)); out.push(await meet('mq_smith', [])); await pump(() => game.state.mode === 'explore', [], 200); for (const id of ['mq_lodge_chest', 'mq_rope_take', 'mq_hooter', 'mq_sledge']) { out.push(await act(id)); await pump(() => game.state.mode === 'explore', [], 200); } for (const id of ['quarry_harness', 'gorse_pommel', 'whinstone_guard']) game.inventory.equip(id); await D.advance(0.3); return { out, bead: game.state.has('mq_bead'), shift: game.state.has('mq_shift_over'), step: game.quests.step.id }; }, left); await shot('smithy');
  check(run, 'quarry', 'Everything in the quarry can be reached, the smith gives up the bead, and the bell ends the shift', all(quarry.out) && quarry.bead && quarry.shift && quarry.step === 'mq_call', JSON.stringify(quarry));
  const map = await ev(async () => { await D.press('KeyM'); await D.advance(0.2); const t = document.querySelector('.menu.on, .map.on, .paper-wrap.on')?.innerText.slice(0, 80) ?? ''; return t; }); await shot('map'); await ev(async () => { await D.press('Escape'); await D.advance(0.2); if (game.state.mode !== 'explore') await D.press('KeyM'); });
  const reload = await ev(async () => { game.save(); const d = game.saves.load(7); return { chapter: d?.chapter, crossed: !!d?.flags.mq_crossed, at: d && Math.round(d.player.z) }; });
  check(run, 'save', 'The map opens and the chapter is saved in its own place', reload.chapter === 7 && reload.crossed && map.length > 3, JSON.stringify({ map, reload }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}
const dark = () => moor('dark', true), bright = () => moor('bright', false);

/** Chapter Seven, from the First Cut to the end, and the journey to earlier places afterwards. */
async function sisters(run, kind) {
  const profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g; await ev(sceneHands); await ev(archiveHands); await ev(filmWatch);
  const left = kind ? 'solara' : 'umbra', answers = kind ? ['Light your fire', 'sorry'] : ['only grown', 'home'];
  await ev(async ({ left, kind }) => {
    game.startChapter(5, false); game.save(); game.startChapter(7, false); const d = structuredClone(game.state.data), kit = d.equipment, other = left === 'solara' ? 'umbra' : 'solara';
    d.flags.sword_left = left; d.inventory[other] = 1; delete d.inventory[left]; d.inventory.still_sword = 1; kit.mainHand = left === 'umbra' ? 'still_sword' : 'umbra'; kit.offHand = left === 'solara' ? 'still_sword' : 'solara';
    for (const f of ['mq_arrived', 'mq_gran_met', 'mq_crossed', 'mq_gate_open', 'mq_bead', 'mq_gift_warm', 'mq_gift_made', 'mq_gift_word', 'mq_shift_over', 'mq_quarrymen_seen', 'u_opened', 'corin_saved']) d.flags[f] = true;
    Object.assign(d.flags, { mq_pans_at: 'far,far,near', with_idony: kind, with_corin: !kind, cat_fate: 'saved', cat_with: true, cat_name: 'Biscuit' }); game.begin(d); D.timing = 'perfect';
    for (const id of ['quarry_harness', 'gorse_pommel', 'whinstone_guard']) { game.inventory.add(id); game.inventory.equip(id); } game.inventory.add('potion', 5); game.player.place(6000, 0, 92, 0); game.world.sync(true); await D.advance(1);
  }, { left, kind });
  const meets = await ev(async () => { pump.step = true; pump.hold = true; const w = await go(6000, 0, 96.8, 0.6); game.player.place(6000, 0, 96.9, 0); await D.advance(0.1); await D.press('KeyE'); await pump(() => game.state.mode === 'dialogue' && D.text().length > 20, [], 200); await D.advance(3); return w; }); await shot('meets');
  const fight = await ev(async (a) => { await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button'), a); await D.advance(1.3); const c = game.stage.current; return { who: c.enemies[0].def?.name, status: c.rule.status(c), ally: !!c.ally, acts: c.actions().map((x) => x.id) }; }, answers); await shot('duel');
  const yields = await ev(async (a) => { pump.hold = false; const r = await pump(() => game.story.people.some((p) => p.id === 'mq_twin'), a, 3000); await D.advance(1.5); return r; }, answers); await shot('twins');
  const film = []; for (const [n, t] of [2, 6.4, 10, 14, 19].entries()) { film.push((await ev(async ({ t, a }) => pump(() => game.cinema.playing && films.length && films.at(-1).time > t, a), { t, a: answers })).ok); await shot(`film-${n + 1}`); }
  const home = await ev(async (a) => { const r = await pump(() => game.state.mode === 'dialogue' && !game.cinema.playing && game.state.data.flags.sword_was, a); await D.advance(2); const s = game.state; return { r, left: s.data.flags.sword_left, was: s.data.flags.sword_was, gear: { ...s.data.equipment }, bag: ['solara', 'umbra', 'still_sword'].filter((i) => game.inventory.has(i)) }; }, answers); await shot('home');
  const both = await ev(async (a) => { pump.hold = true; await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button'), a); await D.advance(1.3); const c = game.stage.current, e = c.actions().find((x) => x.id === 'eclipse'); return { foes: c.enemies.length, ally: !!c.ally, eclipse: e && !e.blocked, before: c.enemies.map((x) => x.health) }; }, answers); await shot('half-made');
  await ev(async () => { document.querySelector('.combat .actions button[data-action="eclipse"]')?.click(); for (let i = 0; i < 30; i++) await D.advance(0.05); }); await shot('eclipse'); const struck = await ev(async () => { for (let i = 0; i < 80 && game.stage.current?.enemies[0].health === 128; i++) await D.advance(0.05); return game.stage.current?.enemies.map((x) => x.health); });
  const won = await ev(async (a) => { pump.hold = false; const r = await pump(() => game.state.mode === 'explore' && game.state.has('sister_home'), a, 3000); await D.advance(1); return { r, films: structuredClone(films), step: game.quests.step.id, people: game.story.people.map((p) => p.id) }; }, answers); await shot('after');
  const after = await ev(() => { const c = game.world; return { ring: c.moor.ring.isEnabled(), trails: [c.moor.trails.solara.isEnabled(), c.moor.trails.umbra.isEnabled()] }; });
  check(run, 'sisters', `${left === 'solara' ? 'Solara' : 'Umbra'} is fought alone, yields, forgives and is forgiven, and both swords are on his back again`, meets === 'arrived' && fight.acts.includes('answer') && !fight.ally && !fight.acts.some((x) => x.startsWith(left)) && yields.ok && film.every(Boolean) && home.r.ok && !home.left && home.was === left && home.bag.join() === 'solara,umbra' && home.gear.mainHand === 'umbra' && home.gear.offHand === 'solara' && won.r.ok && won.films.length === 1 && won.films[0].captions === won.films[0].all && won.step === 'mq_last', JSON.stringify({ meets, fight, yields, film, home, won, after }));
  check(run, 'eclipse', 'Eclipse strikes all three of the half-made at once, with a companion beside him', both.foes === 3 && both.ally && both.eclipse && (!struck || struck.every((h, i) => h < both.before[i])) && after.ring && after.trails.every(Boolean), JSON.stringify({ both, struck, after }));

  const last = await ev(async (a) => { const p = game.story.people.find((q) => q.id === 'mq_smith').actor; await go(p.x, 0, p.z, 1.5); game.player.place(game.player.x, 0, game.player.z, Math.atan2(p.x - game.player.x, p.z - game.player.z)); await D.advance(0.1); const prompt = document.querySelector('.prompt.on')?.innerText; await D.press('KeyE'); await D.advance(1.5); return { prompt }; }, answers); await shot('smith');
  const end = await ev(async (a) => { const r = await pump(() => !!document.querySelector('.menu.on.ending'), a); pump.step = false; return { r, text: document.querySelector('.menu.on.ending')?.innerText.replace(/\n+/g, ' | ') ?? '' }; }, answers); await shot('end');
  const done = await ev(async () => { await click('Keep exploring'); await D.advance(1); const f = game.state.data.flags, out = {}; for (const id of ['mq_smith', 'mq_hesper', 'mq_gran', 'idony', 'corin']) { if (!game.story.people.some((p) => p.id === id)) continue; const n = D.log.length; out[id] = `${await meet(id, [])} ${D.log.length - n}`; await pump(() => game.state.mode === 'explore', [], 60); } return { complete: !!f.chapter_seven_complete, smith: f.smith_fate, together: f.mq_together, out, step: game.quests.step.id, skills: game.state.data.skills }; });
  check(run, 'end', 'The smith is answered, the chapter ends, and everybody has something to say afterwards', end.r.ok && end.text.includes('End of Chapter Seven') && done.complete && done.smith === (kind ? 'forgiven' : 'blamed') && Object.values(done.out).every((t) => t.startsWith('ok') && !t.endsWith(' 0')) && done.skills.includes('eclipse'), JSON.stringify({ last, end, done }));

  const travel = await ev(async () => { const w = await act('mq_cart'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); const menu = document.querySelector('.menu.on.travel')?.innerText.replace(/\n+/g, ' | '), r = await click('Greywater'); await pump(() => game.state.mode === 'explore', [], 60); await D.advance(1); const people = game.story.people.map((p) => p.id), down = await act('gw_enter_again'); await pump(() => game.state.mode === 'explore' && game.player.y < -10, [], 120); const m = await meet('v_pell', []); await pump(() => game.state.mode === 'explore', [], 60); return { w, menu, r, there: game.chapter, people, down, m }; }); await shot('greywater-again');
  const back = await ev(async () => { const up = await act('gw_leave'); await pump(() => game.state.mode === 'explore' && game.player.y > -1, [], 120); const w = await act('travel_on'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); const b = await click('Back to'); await pump(() => game.state.mode === 'explore', [], 60); await D.advance(1); return { up, w, b, chapter: game.chapter, complete: game.state.has('chapter_seven_complete') }; });
  check(run, 'travel', 'The cart leads to Greywater, where people have something new to say, and back', travel.w === 'ok' && travel.r === 'ok' && travel.there === 6 && travel.m === 'ok' && back.w === 'ok' && back.b === 'ok' && back.chapter === 7 && back.complete, JSON.stringify({ travel, back }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}
const sunny = () => sisters('sunny', true), moth = () => sisters('moth', false);

/** Chapter Eight, from the quarry to the calling of the roll, on foot. `kind`: he took the army, and has a cat; otherwise neither. */
async function stillCountry(run, kind) {
  const profile = mkdtempSync(join(tmpdir(), 'souls-')); const g = await open(run, profile), { ev, shot } = g; await ev(sceneHands); await ev(archiveHands); await ev(quietHands);
  const carried = await ev(async (kind) => {
    game.startChapter(7, false); const d = game.state.data; Object.assign(d.flags, { chapter_seven_complete: true, sister_home: true, sword_was: 'umbra', sword_left: false, m_choice: kind ? 'accept' : 'refuse', with_idony: true, with_corin: false, cat_fate: kind ? 'saved' : 'lost', cat_with: kind, cat_name: kind ? 'Biscuit' : '' });
    delete d.inventory.still_sword; for (const id of ['umbra', 'solara', 'quarry_harness', 'gorse_pommel', 'whinstone_guard']) d.inventory[id] = 1; Object.assign(d.equipment, { mainHand: 'umbra', offHand: 'solara' }); if (!d.skills.includes('eclipse')) d.skills.push('eclipse'); d.gold = 77; game.save(); game.toMenu(); await chapter('Eight'); await D.advance(0.3);
    const r = [await click('Bring my own Kael'), await click('Normal')]; pump.step = true; D.timing = 'perfect'; await D.advance(1); return { r, gold: game.state.data.gold, chapter: game.chapter };
  }, kind);
  const opening = await ev(async () => { const r = await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button')); await D.advance(1); return { r, x: game.player.x, people: game.story.people.map((p) => p.id) }; }); await shot('quarry');
  const held = await ev(async () => { const r = await pump(() => /catch hold/.test(D.text())); await D.advance(2); return r; }); await shot('held');
  const over = await ev(async () => { const r = await pump(() => game.player.x > 6900 && game.state.mode === 'dialogue' && D.text().length > 20); await D.advance(1.5); return r; }); await shot('over');
  const awake = await ev(async () => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('rd_arrived')); await D.advance(1); game.render?.(); return { r, step: game.quests.step.id, hour: game.state.data.sky.hour, chapter: game.world.chapter, ally: !!game.story.ally, cat: game.cityLife.withKael, people: game.story.people.map((p) => p.id), patrols: game.story.patrols.length }; }); await shot('doorstep');
  check(run, 'arrive', 'Kael goes over the doorstep in a scene, not in a fight, and wakes in the quiet country without the living', all(carried.r) && carried.gold === 77 && carried.chapter === 8 && opening.r.ok && opening.x < 6100 && opening.people.includes('rd_living') && held.ok && over.ok && awake.r.ok && awake.step === 'rd_ask' && awake.chapter === 8 && !awake.ally && awake.cat === kind && awake.patrols === 4, JSON.stringify({ carried, opening, held, over, awake }));

  await ev(async () => { game.player.place(7000, 0, -44, 0); game.camera.yaw = 0; game.camera.snap(); await D.advance(0.6); }); await shot('village');
  const edda = await ev(async (kind) => { const out = [await meet('edda', ['captain'])]; await pump(() => game.state.mode === 'explore', [], 80); out.push(await meet('edda', [kind ? 'Come with me' : 'What is this place'])); await pump(() => game.state.mode === 'explore', ['Not now'], 80); await D.advance(0.5); return { out, step: game.quests.step.id, ally: !!game.story.ally, word: game.state.has('edda_word') || game.state.has('idony_heard_edda') }; }, kind); await shot('edda');
  const village = await ev(async (kind) => { const out = []; for (const id of ['rd_edda_chest', 'rd_badge', 'rd_voss_receipt', 'rd_voss_chest', 'rd_tree', 'rd_annis_chest', 'rd_cradle', 'rd_fares', 'rd_ferry_chest']) { out.push(await act(id)); await pump(() => game.state.mode === 'explore', [], 80); } out.push(await meet('rd_voss', ['no refunds'])); await pump(() => game.state.mode === 'explore', ['no refunds'], 80); for (const id of ['lamp_pommel']) game.inventory.equip(id); return { out, voss: game.state.has('rd_vouch_voss') }; }, kind); await shot('voss');
  const annis = await ev(async (kind) => { const w = await meetStart('rd_annis'); await D.advance(1.2); return w; }, kind); await shot('annis');
  const lamp = await ev(async (kind) => { await pump(() => game.state.mode === 'explore', [kind ? 'I am late' : 'He is well'], 200); return { vouch: game.state.has('rd_vouch_annis'), told: game.state.data.flags.annis_told, map: await (async () => { await D.press('KeyM'); await D.advance(0.3); return true; })() }; }, kind); await shot('map'); await ev(async () => { await D.press('Escape'); await D.advance(0.2); if (game.state.mode !== 'explore') await D.press('KeyM'); });
  check(run, 'village', 'Every house can be entered and searched, and three people there will say who he is', all(edda.out) && edda.ally === kind && all(village.out) && village.voss && annis === 'ok' && lamp.vouch && lamp.told === (kind ? 'told' : 'kept'), JSON.stringify({ edda, village, annis, lamp }));

  const wrong = await ev(async () => { const before = game.state.data.flags.rd_boat_at, r = await ferry('dog'); const stays = game.state.data.flags.rd_boat_at === before, hints = []; await go(7000, 0, -9, 1); for (const h of await listen(3)) hints.push(h); const over = await ferry('sheep'); const moved = game.state.data.flags.rd_boat_at, restart = !!game.quietLife.restart; game.quietLife.restart?.(); await D.advance(0.3); return { r, stays, hints, over, moved, restart, again: game.state.data.flags.rd_boat_at, z: game.player.z }; }); await shot('bank');
  const mid = await ev(async () => { const o = game.quietLife.offers().find((x) => x.prompt.includes('sheep')); await go(o.x, 0, o.z, 0.8); await D.press('KeyE'); await D.advance(3); return D.pos(); }); await shot('boat');
  const river = await ev(async () => { await pump(() => game.state.mode === 'explore', [], 200); const out = []; for (const w of ['alone', 'dog', 'sheep', 'barley', 'alone', 'sheep']) out.push(await ferry(w)); await pump(() => game.state.mode === 'explore' && game.state.has('rd_crossed'), [], 200); await D.advance(1); return { out, step: game.quests.step.id, z: game.player.z, people: game.story.people.map((p) => p.id) }; }); await shot('over-the-river');
  check(run, 'boat', 'The boat refuses what would go wrong, gives hints, can be begun again, and then all three are over', wrong.stays && new Set(wrong.hints).size > 1 && wrong.over === 'ok' && wrong.restart && wrong.again === 'ssss' && wrong.z < -4 && all(river.out) && river.step === 'rd_report' && river.z > 6, JSON.stringify({ wrong, mid, river }));

  const field = await ev(async () => { const out = [await meet('rd_col', ['whistle', 'knew you'])]; await pump(() => game.state.mode === 'explore', ['whistle', 'knew you'], 80); out.push(await meet('rd_kerrow', ['moment'])); await pump(() => game.state.mode === 'explore', ['moment'], 200); for (const id of ['rd_book', 'rd_muster_chest', 'rd_satchel']) { out.push(await act(id)); await pump(() => game.state.mode === 'explore', [], 200); } game.inventory.equip('front_rank_plate'); await D.advance(0.3); game.player.place(7000, 0, 20, 0); game.camera.yaw = 0; game.camera.snap(); await D.advance(0.8); return { out, step: game.quests.step.id, col: game.state.has('rd_vouch_col') }; }); await shot('field');
  const rank = await ev(async () => { await go(7000, 0, 24, 1); const hints = await listen(3), first = await place(0), changed = !!game.quietLife.restart; game.quietLife.restart?.(); await D.advance(0.3); const out = []; for (let i = nextInRank(); i >= 0 && out.length < 12; i = nextInRank()) out.push(await place(i)); await pump(() => game.state.mode === 'explore' && game.state.has('rd_line_done'), [], 200); await D.advance(0.5); return { hints, first, changed, out, done: game.state.has('rd_line_done'), at: game.state.data.flags.rd_rank_at, step: game.quests.step.id }; }); await shot('front-rank');
  check(run, 'rank', 'The front rank can be put in order by asking, begun again, and hinted at, and the roll is called', all(field.out) && field.step === 'rd_rank' && new Set(rank.hints).size > 1 && rank.first === 'ok' && rank.changed && all(rank.out) && rank.done && rank.step === 'rd_place', JSON.stringify({ field, rank }));
  const north = await ev(async () => { const out = []; for (const id of ['rd_lodge_books', 'rd_lodge_chest']) { out.push(await act(id)); await pump(() => game.state.mode === 'explore', [], 200); } game.inventory.equip('two_keys_guard'); await D.advance(0.3); const w = await go(7000, 0, 71.6, 1.5); await pump(() => game.state.mode === 'explore', [], 200); await D.advance(0.3); await D.press('KeyE'); await D.advance(0.5); const said = D.text() || document.querySelector('.thought.on, .hud .think, .toast')?.innerText; return { out, w, said, mode: game.state.mode, fate: game.state.has('gate_fate') }; }); await shot('gate');
  const saved = await ev(() => { game.save(); const d = game.saves.load(8); return { chapter: d?.chapter, line: !!d?.flags.rd_line_done, old: !!game.saves.load(7)?.flags.chapter_seven_complete }; });
  check(run, 'north', 'The lodge can be searched, the Gatekeeper sends him back to settle first, and the chapter has its own save', all(north.out) && north.w === 'arrived' && !north.fate && north.mode !== 'combat' && saved.chapter === 8 && saved.line && saved.old, JSON.stringify({ north, saved }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}
const lamp = () => stillCountry('lamp', true), lace = () => stillCountry('lace', false);

/** Chapter Eight, from the empty place to the end: every way of meeting the debt, and every end of the Gatekeeper. */
async function debt(run, how, fate, { cat, edda, answers }) {
  const profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g; await ev(sceneHands); await ev(archiveHands); await ev(quietHands); await ev(filmWatch);
  const accepted = ['served', 'won', 'stood'].includes(how); answers = ['space at the end', ...answers, { named: 'Your name is Tobit', left: 'I do not know what', slain: 'Finish it' }[fate]];
  await ev(async ({ accepted, cat, edda, fate }) => {
    game.startChapter(7, false); game.save(); game.startChapter(8, false); const d = structuredClone(game.state.data);
    for (const f of ['rd_arrived', 'rd_edda_met', 'rd_crossed', 'rd_kerrow_met', 'rd_line_done', 'rd_voss_met', 'rd_vouch_voss', 'rd_vouch_annis', 'rd_lamp_seen', 'rd_porter_heard', 'corin_saved', 'seen_rd_intro']) d.flags[f] = true;
    Object.assign(d.flags, { m_choice: accepted ? 'accept' : 'refuse', thrale_freed: !accepted, rd_porter_name: fate === 'named', with_edda: edda, with_idony: cat, with_corin: !cat, cat_fate: cat ? 'saved' : 'lost', cat_with: cat, cat_name: cat ? 'Biscuit' : '', rd_boat_at: 'nnnn', rd_rank_at: 'nell,hobb,dunn,ferris,ansel' });
    game.begin(d); D.timing = 'perfect'; for (const id of ['front_rank_plate', 'lamp_pommel', 'two_keys_guard']) { game.inventory.add(id); game.inventory.equip(id); } game.inventory.add('potion', 5); game.player.place(6992, 0, 24, 0); game.world.sync(true); pump.step = true; await D.advance(1);
  }, { accepted, cat, edda, fate });
  const asked = await ev(async (a) => { await go(6992.4, 0, 26.2, 0.5); const p = game.story.people.find((q) => q.id === 'rd_kerrow').actor; game.player.place(game.player.x, 0, game.player.z, Math.atan2(p.x - game.player.x, p.z - game.player.z)); await D.advance(0.1); const prompt = document.querySelector('.prompt.on')?.innerText; await D.press('KeyE'); const cause = await pump(() => /YOUR CHOICE AT CAIRNHOLD/.test(D.text()), a); await D.advance(1); return { prompt, cause, text: D.text().slice(0, 260) }; }, answers); await shot('cause');
  let fight = null, film = null; if (how !== 'stood' && how !== 'guest') {
    fight = await ev(async (a) => { pump.hold = true; await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button'), a); await D.advance(1.3); const c = game.stage.current; return { who: c.enemies.map((e) => e.def.id), status: c.rule.status(c), ally: !!c.ally, meter: c.rule.meter?.label }; }, answers); await shot('debt-fight'); await ev(() => { pump.hold = false; });
    if (how === 'won') { film = await ev(async (a) => pump(() => game.cinema.playing && films.length && films.at(-1).time > 9, a, 3000), answers); await shot('debt-film'); }
  }
  const met = await ev(async (a) => { const r = await pump(() => game.state.has('debt') && game.state.mode === 'explore', a, 3000); await D.advance(0.6); const f = game.state.data.flags; return { r, debt: f.debt, met: !!f.debt_met, step: game.quests.step.id, people: game.story.people.map((p) => p.id), health: game.stats.health === game.stats.maxHealth }; }, answers); await shot('debt-met');
  check(run, 'debt', `The debt is met: ${how}`, asked.cause.ok && met.r.ok && met.debt === how && met.met === (how !== 'stood') && met.step === 'rd_gate' && (!fight || !fight.ally) && (how !== 'won' || film.ok && !met.people.includes('rd_thrale')), JSON.stringify({ asked, fight, film, met }));

  const meets = await ev(async () => { const n = films.length; window.filmsBefore = n; const talk = await meet('rd_kerrow', []); await pump(() => game.state.mode === 'explore', [], 80); game.story.patrols.length && game.story.clearNear(7000, 60, 20); const w = await go(7000, 0, 71.4, 0.6); game.player.place(game.player.x, 0, game.player.z, 0); await D.advance(0.1); await D.press('KeyE'); const r = await pump(() => game.state.mode === 'dialogue' && D.text().length > 20, [], 100); await D.advance(1.2); return { talk, w, r }; }); await shot('gatekeeper');
  const boss = await ev(async (a) => { pump.hold = true; await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button'), a); await D.advance(1.3); const c = game.stage.current; return { who: c.enemies[0].def.name, status: c.rule.status(c), ally: !!c.ally, vouch: c.actions().find((x) => x.id === 'vouch')?.label }; }, answers); await shot('boss');
  await ev(async () => { document.querySelector('.combat .actions button[data-action="attack"]').click(); for (let i = 0; i < 26; i++) await D.advance(0.05); }); await shot('boss-blow');
  const yields = await ev(async (a) => { pump.hold = false; const r = await pump(() => game.state.mode === 'dialogue' && /pen has snapped/.test(D.text()), a, 3000); await D.advance(1); return r; }, answers); await shot('yield');
  const films2 = []; if (fate !== 'left') for (const [n, t] of [2, 6.5, 11, 15].entries()) { films2.push((await ev(async ({ t, a }) => pump(() => game.cinema.playing && films.length > window.filmsBefore && films.at(-1).time > t, a), { t, a: answers })).ok); await shot(`film-${n + 1}`); }
  const out = await ev(async (a) => { const r = await pump(() => game.state.has('king_knows') || /K comes up/.test(D.text()), a); await D.advance(1); return r; }, answers); await shot('name');
  const dark = await ev(async (a) => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('gate_fate'), a); await D.advance(2.5); return { r, fate: game.state.data.flags.gate_fate, hour: game.state.data.sky.hour, step: game.quests.step.id, objective: document.querySelector('.objective, .quest')?.innerText, z: game.player.z, leading: game.quietLife.leading, patrols: game.story.patrols.length, fov: game.camera.camera.fov, films: structuredClone(films) }; }, answers); await shot('way-home');
  check(run, 'gate', `The Gatekeeper is beaten and ${fate}, and somebody shows the way home in the dark`, meets.talk === 'ok' && meets.w === 'arrived' && meets.r.ok && !!boss.vouch && boss.ally === edda && yields.ok && films2.every(Boolean) && (fate === 'left' || dark.films.at(-1).captions === dark.films.at(-1).all) && out.ok && dark.r.ok && dark.fate === fate && dark.leading && dark.patrols === 0 && dark.hour === 21.3 && dark.step === 'rd_home' && dark.fov === 0.95, JSON.stringify({ meets, boss, yields, films2, out, dark }));

  const walk = await ev(async () => { const w = await go(7000, 0, -34, 1.5); await D.advance(1); const guide = game.cityLife.withKael ? game.cityLife.cat : game.quietLife.dog; return { w, guide: guide && [Math.round(guide.x), Math.round(guide.z)], z: game.player.z }; }); await shot('dark-lane');
  const home = await ev(async () => { const i = D.find('rd_step_home'), w = await go(...i.at, 1); game.player.place(game.player.x, 0, game.player.z, Math.PI); await D.advance(0.1); await D.press('KeyE'); const r = await pump(() => game.state.mode === 'dialogue' && game.player.x < 6100 && D.text().length > 10); await D.advance(1.5); return { w, r }; }); await shot('wakes');
  const last = await ev(async (a) => { const r = await pump(() => game.state.data.sky.hour > 19 && game.player.x < 6100 && game.state.mode === 'dialogue', a); await D.advance(1.5); return r; }, answers); await shot('evening');
  const end = await ev(async (a) => { const r = await pump(() => !!document.querySelector('.menu.on.ending'), a); pump.step = false; return { r, text: document.querySelector('.menu.on.ending')?.innerText.replace(/\n+/g, ' | ') ?? '', saved: game.saves.load(8)?.player }; }, answers); await shot('end');
  const stay = await ev(async () => { await click('Keep exploring'); await pump(() => game.state.mode === 'explore', [], 80); await D.advance(1); const out = {}; for (const id of ['v_hesper', 'v_smith', 'v_gran']) { const n = D.log.length; out[id] = `${await meet(id, [])} ${D.log.length - n}`; await pump(() => game.state.mode === 'explore', [], 60); } return { chapter: game.chapter, story: game.state.data.chapter, visiting: game.state.data.visiting, out, complete: game.state.has('chapter_eight_complete') }; }); await shot('moor-again');
  const onward = await ev(async () => { const w = await act('set_out_ostrey'); await pump(() => !!document.querySelector('.menu.on.ending'), [], 60); const nine = /Chapter Nine/.test(document.querySelector('.menu.on.ending')?.innerText ?? ''), stay = await click('Keep exploring'); await pump(() => game.state.mode === 'explore', [], 60); return [w, nine ? 'ok' : 'no Chapter Nine', stay]; });
  const back = await ev(async () => { const w = await act('travel_on'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); const menu = document.querySelector('.menu.on.travel')?.innerText.replace(/\n+/g, ' | '), b = await click('Back to'); await pump(() => game.state.mode === 'explore', [], 60); await D.advance(1); const talks = []; for (const id of ['rd_voss', 'rd_annis']) talks.push(await meet(id, [])), await pump(() => game.state.mode === 'explore', [], 60); return { w, menu, b, chapter: game.chapter, x: game.player.x, hour: game.state.data.sky.hour, step: game.quests.step.id, talks }; }); await shot('back');
  check(run, 'home', 'Kael wakes in the quarry, the chapter ends, and he can go to the moor and back', walk.w === 'arrived' && home.w === 'arrived' && home.r.ok && last.ok && end.r.ok && end.text.includes('End of Chapter Eight') && end.saved?.x > 6900 && stay.chapter === 7 && stay.complete && all(onward) && all(Object.values(stay.out).map((t) => t.startsWith('ok') && !t.endsWith(' 0') ? 'ok' : t)) && back.w === 'ok' && back.b === 'ok' && back.chapter === 8 && back.x > 6900 && all(back.talks) && back.hour === 6.4, JSON.stringify({ walk, home, last, end, stay, onward, back }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}
const served = () => debt('served', 'served', 'named', { cat: true, edda: true, answers: ['I took it', 'Step on to'] }), duel = () => debt('duel', 'won', 'left', { cat: false, edda: true, answers: ['fair fight', 'insulted'] }), stood = () => debt('stood', 'stood', 'slain', { cat: true, edda: false, answers: ['Is there anybody', 'Thank you, Sergeant'] });
const guest = () => debt('guest', 'guest', 'named', { cat: false, edda: false, answers: ['I cannot stop'] }), relief = () => debt('relief', 'paid_other', 'left', { cat: true, edda: true, answers: ['It is my turn'] });

/** Chapter Nine, from the end of Chapter Eight to the last quiet night: the way in, the loaves, the lamps, Dame Idony, and home. */
async function returned(run, kind) {
  const profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g; await ev(sceneHands); await ev(archiveHands); await ev(fallenHands);
  const carried = await ev(async (kind) => {
    game.startChapter(8, false); const d = game.state.data; Object.assign(d.flags, { chapter_eight_complete: true, m_choice: kind ? 'accept' : 'refuse', debt: kind ? 'stood' : 'guest', debt_met: !kind, thrale_freed: !kind, marshal_fate: kind ? 'spared' : 'slain', archivist_fate: kind ? 'spared' : 'slain', corin_saved: true, with_idony: kind, with_corin: !kind, camp_dead: kind ? 'in' : 'out', cat_fate: kind ? 'saved' : 'lost', cat_with: kind, cat_name: kind ? 'Biscuit' : '', home_done: kind, boy_home: true });
    for (const id of ['front_rank_plate', 'lamp_pommel', 'two_keys_guard']) { d.inventory[id] = 1; } d.gold = 91; game.save(); game.toMenu(); await chapter('Nine'); await D.advance(0.3);
    const r = [await click('Bring my own Kael'), await click('Normal')]; pump.step = true; D.timing = 'perfect'; await D.advance(1); return { r, gold: game.state.data.gold, chapter: game.chapter };
  }, kind);
  const opening = await ev(async () => { const r = await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button')); await D.advance(1); return { r, leader: game.story.people.find((p) => p.id === 'fk_leader')?.name, text: D.text() }; }); await shot('gate');
  const inside = await ev(async () => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('fk_arrived')); await D.advance(1); return { r, step: game.quests.step.id, ally: !!game.story.ally, cat: game.cityLife.withKael, people: game.story.people.map((p) => p.id), patrols: game.story.patrols.length }; }); await shot('inside');
  check(run, 'arrive', 'Kael comes back to Ostrey with his own things, and is met at the gate', all(carried.r) && carried.gold === 91 && carried.chapter === 9 && opening.r.ok && opening.leader === (kind ? 'General Thrale' : 'Sergeant Kerrow') && !/[{}]/.test(opening.text) && inside.r.ok && inside.step === 'fk_map' && inside.ally && inside.cat === kind && inside.patrols === 4, JSON.stringify({ carried, opening, inside }));

  const south = await ev(async () => { const out = []; for (const id of ['fk_gate_chest', 'fk_cart_chest', 'fk_rope_chest']) { out.push(await act(id)); await pump(() => game.state.mode === 'explore', [], 80); } game.inventory.equip('ninth_harness'); game.inventory.equip('bell_guard'); game.player.place(2000, 0, -24, 0); game.camera.yaw = 0; game.camera.snap(); await D.advance(0.8); return out; }); await shot('bridge');
  const over = await ev(async () => { const w = await go(2000, 0, 2, 1); return { w, y: game.player.y }; }); await ev(async () => { game.player.place(2001, 0, 7, 0); game.camera.yaw = 0; game.camera.snap(); await D.advance(0.8); }); await shot('square');
  const asked = await ev(async () => { const out = [await meet('fk_bakers', [])]; for (const c of ['dead', 'sixty', 'harrowmere', 'camp', 'bakers']) { out.push(await meet(`fk_${c}`, [])); await pump(() => game.state.mode === 'explore', [], 80); } return { out, heard: ['dead', 'sixty', 'harrowmere', 'camp', 'bakers'].filter((c) => game.state.has(`fk_heard_${c}`)).length, step: game.quests.step.id }; }); await shot('asked');
  const slate = await ev(async () => { const i = D.find('fk_slate'), w = await go(...i.at, 0.9); game.player.place(game.player.x, 0, game.player.z, Math.atan2(i.at[0] - game.player.x, i.at[2] - game.player.z)); await D.advance(0.1); await D.press('KeyE'); await D.advance(0.5); return { w, text: D.text() }; }); await shot('slate');
  const loaves = await ev(async () => { await pump(() => game.state.mode === 'explore', [], 80); const hints = await listen(3), a = await loaf(0), b = await loaf(1), changed = !!game.fallenLife.restart, now = game.state.data.flags.fk_posting; game.fallenLife.restart?.(); await D.advance(0.3); return { hints, a, b, changed, now, again: game.state.data.flags.fk_posting }; }); await shot('loaves');
  const right = await ev(async () => { const out = []; for (let n = 0; n < 5 && !game.state.has('fk_posted'); n++) { const [i, j] = nextLoaf(); if (i < 0) break; out.push(await loaf(i), await loaf(j)); } await pump(() => game.state.mode === 'explore' && game.state.has('fk_posted'), [], 200); await D.advance(0.5); return { out, posted: game.state.has('fk_posted'), step: game.quests.step.id, posts: game.story.people.filter((p) => /^fk_(dead|sixty|harrowmere|camp|bakers)$/.test(p.id)).map((p) => [p.id, Math.round(p.actor.x), Math.round(p.actor.z)]) }; });
  check(run, 'loaves', 'The bridge can be crossed, all five are asked, and the loaves can be moved, begun again and put right', all(south) && over.w === 'arrived' && all(asked.out) && asked.heard === 5 && asked.step === 'fk_post' && slate.text.includes('That is all of them') && new Set(loaves.hints).size > 1 && loaves.a === 'ok' && loaves.b === 'ok' && loaves.changed && loaves.again !== loaves.now && all(right.out) && right.posted && right.step === 'fk_said', JSON.stringify({ south, over, asked, slate, loaves, right }));

  const lamps = await ev(async (kind) => { const out = [await meet('fk_lamplighter', ['Give me the taper'])]; await pump(() => game.state.mode === 'explore', [], 80); for (let i = 0; i < (kind ? 5 : 1); i++) out.push(await taper()); if (kind) await pump(() => game.state.has('fk_lamps_done') && game.state.mode === 'explore', [], 200); for (const id of ['fk_dog_grave', 'fk_alms_chest', 'fk_tower_chest', 'fk_fountain']) { out.push(await act(id)); await pump(() => game.state.mode === 'explore', [], 80); } return { out, done: game.state.has('fk_lamps_done'), collar: game.inventory.has('button_collar') }; }, kind);
  await ev(async () => { game.player.place(1998, 0, -52, 0); game.camera.yaw = 2.8; game.camera.snap(); await D.advance(0.6); }); await shot('lamp');
  const idony = await ev(async () => { await go(1998.6, 0, 26.6, 0.8); const o = game.story.finales?.fallen?.idonyWaits; game.player.place(1998.6, 0, 26.6, Math.PI); await D.advance(0.2); const prompt = document.querySelector('.prompt.on')?.innerText; await D.press('KeyE'); const r = await pump(() => game.state.mode === 'dialogue' && D.text().length > 20, [], 100); await D.advance(1.5); return { prompt, r }; }); await shot('idony');
  const cleared = await ev(async (kind) => { const r = await pump(() => game.state.has('fk_cleared') && game.state.mode === 'explore', [kind ? 'shake her hand' : 'You came back']); return { r, said: game.state.data.flags.idony_public, hour: game.state.data.sky.hour, step: game.quests.step.id }; }, kind); await shot('evening');
  check(run, 'idony', 'The lamps can be lit, the places searched, and Dame Idony says it in public', all(lamps.out) && lamps.done === kind && lamps.collar && /Idony/.test(idony.prompt ?? '') && idony.r.ok && cleared.r.ok && cleared.said === (kind ? 'hand' : 'back') && cleared.hour > 19 && cleared.step === 'fk_eve', JSON.stringify({ lamps, idony, cleared }));

  const home = await ev(async () => { const i = D.find('fk_home_in'), w = await go(...i.at, 1.4); game.player.place(game.player.x, 0, game.player.z, Math.PI); await D.advance(0.1); const prompt = document.querySelector('.prompt.on')?.innerText; await D.press('KeyE'); const r = await pump(() => game.state.mode === 'dialogue' && game.state.has('fk_evening') && D.text().length > 10, [], 200); await D.advance(1.5); return { w, prompt, r }; }); await shot('home');
  const there = await ev(async () => { await pump(() => game.state.mode === 'explore'); const out = []; for (const id of ['fk_maren', 'fk_hesper', 'fk_tam']) { out.push(await meet(id, [])); await pump(() => game.state.mode === 'explore', [], 80); } out.push(await act('fk_under_bed')); await pump(() => game.state.mode === 'explore', [], 80); return { out, ends: ['home_done', 'fk_tam'].every((f) => game.state.has(f)), step: game.quests.step.id, people: game.story.people.map((p) => p.id) }; }); await shot('company');
  const night = await ev(async () => { const i = D.find('fk_rest'), w = await go(...i.at, 1); game.player.place(game.player.x, game.player.y, game.player.z, Math.atan2(i.at[0] - game.player.x, i.at[2] - game.player.z)); await D.advance(0.1); await D.press('KeyE'); const r = await pump(() => game.state.mode === 'dialogue' && game.state.data.sky.hour > 23, [], 200); await D.advance(1.5); return { w, r }; }); await shot('night');
  const woken = await ev(async (kind) => { const r = await pump(() => game.state.has('fk_slept') && game.state.mode === 'explore', [kind ? 'What do you want' : 'some other way']); await D.advance(0.6); game.save(); const d = game.saves.load(9); return { r, promise: game.state.data.flags.fk_promise, step: game.quests.step.id, hour: game.state.data.sky.hour, saved: d?.chapter, old: !!game.saves.load(8)?.flags.chapter_eight_complete }; }, kind); await shot('dawn');
  check(run, 'home', 'He can go home, sit with whoever is there, and sleep; and the chapter has its own save', home.r.ok && all(there.out) && there.ends && there.step === 'fk_rest' && night.r.ok && woken.r.ok && woken.promise === (kind ? 'ask' : 'keep') && woken.step === 'fk_hold' && woken.saved === 9 && woken.old, JSON.stringify({ home, there, night, woken }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}
const home = () => returned('home', true), stranger = () => returned('stranger', false);

/** Chapter Nine, from first light to the end: how many streets hold by themselves, hide and seek, and every end of the King. */
async function throne(run, fate, { calls, cat, ally, truths }) {
  const profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g; await ev(sceneHands); await ev(archiveHands); await ev(fallenHands); await ev(filmWatch);
  const answers = [{ judged: 'Stand up, and hear it', spared: 'You are not a king any more', daughter: 'It is not mine to say' }[fate]], strong = calls === 0;
  await ev(async ({ calls, cat, ally, strong, truths }) => {
    game.startChapter(8, false); game.save(); game.startChapter(9, false); const d = structuredClone(game.state.data);
    for (const f of ['fk_arrived', 'fk_map_seen', 'fk_posted', 'fk_cleared', 'fk_evening', 'fk_slept', 'fk_home_gift', 'home_done', 'seen_fk_intro', 'corin_saved']) d.flags[f] = true;
    Object.assign(d.flags, { fk_posting: 'dead,sixty,harrowmere,camp,bakers', debt: calls ? 'stood' : 'guest', m_choice: calls ? 'accept' : 'refuse', thrale_freed: !calls, marshal_fate: calls ? 'slain' : 'spared', camp_dead: 'in', fk_lamps_done: true, with_idony: ally === 'idony', with_corin: ally === 'corin', cat_fate: cat ? 'saved' : 'lost', cat_with: cat, cat_name: cat ? 'Biscuit' : '', fk_collar: truths, rd_vouch_annis: truths, guard_fate: truths ? 'relieved' : 'slain', king_words: truths ? 'truth' : '' });
    game.begin(d); D.timing = 'perfect'; if (truths) game.inventory.add('button_collar'); for (const id of ['ninth_harness', 'lamp_pommel', 'bell_guard']) { game.inventory.add(id); game.inventory.equip(id); } game.inventory.add('potion', 5); game.player.place(1964.4, 0, -50.4, 0); game.world.sync(true); pump.step = true; await D.advance(1);
  }, { calls, cat, ally, strong, truths });
  const out = await ev(async () => { const i = D.find('fk_out'), w = await go(...i.at, 1.5); await D.press('KeyE'); const r = await pump(() => game.state.mode === 'dialogue' && D.text().length > 10, [], 200); await D.advance(1.5); return { w, r }; }); await shot('streets');
  const seen = []; for (let i = 0; i < calls; i++) { seen.push(await ev(async (i) => { pump.hold = true; await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button')); await D.advance(1.2); const c = game.stage.current; return c.enemies.map((e) => e.def.id).join('+'); }, i)); await shot(`street-${i + 1}`); await ev(async () => { pump.hold = false; await pump(() => game.state.mode !== 'combat'); }); }
  const held = await ev(async () => { const r = await pump(() => game.state.has('fk_held') && game.state.mode === 'explore'); await D.advance(1); return { r, step: game.quests.step.id, at: D.pos(), hour: game.state.data.sky.hour }; }); await shot('held');
  check(run, 'dawn', `${calls || 'No'} streets need him, and all of them hold`, out.r.ok && seen.length === calls && seen.every(Boolean) && held.r.ok && held.step === 'fk_father' && Math.round(held.hour) === 8, JSON.stringify({ out, seen, held }));

  const father = await ev(async () => { await D.walk(2000, 0, 46, 1); const r = await pump(() => game.state.mode === 'dialogue' && D.text().length > 10, [], 200); await D.advance(1.5); return r; }); await shot('father');
  const guards = await ev(async () => { pump.hold = true; await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button')); await D.advance(1.2); const c = game.stage.current; return { who: c.enemies.map((e) => e.def.id), status: c.rule.status(c) }; }); await shot('father-fight');
  const found = await ev(async () => { pump.hold = false; const r = await pump(() => game.state.has('fk_seek_on') && game.state.mode === 'explore', [], 2000); await D.advance(0.5); const hints = await listen(3), out = [await seek('aldren')]; await pump(() => game.state.mode === 'explore', [], 60); return { r, hints, out, round: game.state.data.flags.fk_seek_at ?? 0 }; }); await shot('court');
  const seek = await ev(async () => { const out = [await window.seek('Edric')]; await pump(() => game.state.mode === 'dialogue', [], 60); await D.advance(1.2); return out; }); await shot('ismay');
  const keys = await ev(async () => { await pump(() => game.state.mode === 'explore', [], 200); const out = [await window.seek('barrel')]; await pump(() => game.state.mode === 'explore' && game.state.data.flags.fk_seek_at === 2, [], 200); out.push(await window.seek('Maude')); await pump(() => game.state.mode === 'explore' && game.state.has('fk_doors'), ['What do you want me', 'Why do you'], 300); await D.advance(1); return { out, collar: game.state.has('fk_collar_given'), step: game.quests.step.id }; });
  check(run, 'court', 'The old King is beaten and yields, and hide and seek ends with the key', father.ok && guards.who.length === 3 && found.r.ok && new Set(found.hints).size > 1 && all(found.out) && found.round === 0 && all(seek) && all(keys.out) && keys.collar === truths && keys.step === 'fk_king', JSON.stringify({ father, guards, found, seek, keys }));

  const hall = await ev(async () => { const w = await go(2000, 0, 74, 1), chest = await act('fk_hall_chest'); await pump(() => game.state.mode === 'explore', [], 80); game.inventory.equip('nightlight_pommel'); await D.advance(0.3); await go(2000, 0, 76, 1); game.camera.yaw = 0; game.player.yaw = 0; game.camera.snap(); await D.advance(0.5); return { w, chest }; }); await shot('hall');
  const king = await ev(async () => { window.filmsBefore = films.length; const w = await go(2000, 0, 81, 1); game.player.place(game.player.x, 0, game.player.z, 0); await D.advance(0.1); await D.press('KeyE'); const r = await pump(() => game.state.mode === 'dialogue' && D.text().length > 10, [], 200); await D.advance(1.5); return { w, r }; }); await shot('king');
  const boss = await ev(async (a) => { pump.hold = true; await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button'), a); await D.advance(1.3); const c = game.stage.current; return { who: c.enemies[0].def.name, status: c.rule.status(c), ally: !!c.ally, tell: c.actions().find((x) => x.id === 'tell')?.label }; }, answers); await shot('boss');
  await ev(async () => { document.querySelector('.combat .actions button[data-action="tell"]').click(); for (let i = 0; i < 26; i++) await D.advance(0.05); }); await shot('boss-told');
  const yields = await ev(async (a) => { pump.hold = false; const r = await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on') && !game.stage.current, a, 3000); await D.advance(1); return { r, text: D.text().slice(0, 120) }; }, answers); await shot('yield');
  const parts = []; for (const [n, t] of [2, 6.5, 11, 15].entries()) { parts.push((await ev(async ({ t, a }) => pump(() => game.cinema.playing && films.length > window.filmsBefore && films.at(-1).time > t, a), { t, a: answers })).ok); await shot(`film-${n + 1}`); }
  const after = await ev(async (a) => { const r = await pump(() => !game.cinema.playing && D.text().length > 20 && films.length > window.filmsBefore, a); await D.advance(1.2); return { r, people: game.story.people.map((p) => p.id) }; }, answers); await shot('after');
  const first = await ev(async (a) => { const r = await pump(() => game.story.people.some((p) => p.id === 'fk_first' && p.actor.y > -4.5), a); await D.advance(1); return r; }, answers); await shot('rises');
  const risen = await ev(async (a) => { for (let i = 0; i < 90; i++) await D.advance(0.1); return D.text().slice(0, 100); }, answers); await shot('risen');
  const end = await ev(async (a) => { const r = await pump(() => !!document.querySelector('.menu.on.ending'), a); pump.step = false; return { r, text: document.querySelector('.menu.on.ending')?.innerText.replace(/\n+/g, ' | ') ?? '', fate: game.state.data.flags.king_fate, saved: !!game.saves.load(9)?.flags.chapter_nine_complete, film: films.at(-1), fov: game.camera.camera.fov }; }, answers); await shot('end');
  check(run, 'king', `The King falls and is ${fate}, and somebody comes up through the door`, hall.w === 'arrived' && hall.chest === 'ok' && king.r.ok && !!boss.tell && boss.ally === !!ally && yields.r.ok && parts.every(Boolean) && after.r.ok && first.ok && end.r.ok && end.fate === fate && end.saved && end.film.captions === end.film.all && end.text.includes('End of Chapter Nine'), JSON.stringify({ hall, king, boss, yields, parts, after, first, risen, end }));

  const stay = await ev(async (fate) => { await click('Keep exploring'); await pump(() => game.state.mode === 'explore', [], 80); await D.advance(1); const out = []; for (const id of ['fk_bakers', 'fk_harrowmere', 'fk_camp', 'fk_hesper', ...(fate === 'judged' ? [] : ['fk_hal'])]) { out.push(await meet(id, [])); await pump(() => game.state.mode === 'explore', [], 80); } return { out, hal: game.story.people.some((p) => p.id === 'fk_hal'), step: game.quests.step.id, patrols: game.story.patrols.length, look: await act('fk_doors_after') }; }, fate); await shot('stay');
  const away = await ev(async () => { game.state.set('x_probe'); const list = game.menu.travelPlaces?.() ?? null; return { chapter: game.chapter, list }; });
  check(run, 'stay', 'Afterwards he can stay, and everybody has something to say', all(stay.out) && stay.hal === (fate !== 'judged') && stay.step === 'fk_free' && stay.patrols === 0 && stay.look === 'ok', JSON.stringify({ stay, away }));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}
const judged = () => throne('judged', 'judged', { calls: 2, cat: true, ally: 'idony', truths: false }), spared = () => throne('spared', 'spared', { calls: 0, cat: false, ally: 'corin', truths: true }), daughter = () => throne('daughter', 'daughter', { calls: 2, cat: true, ally: null, truths: true });

/** Chapter Ten, from the end of Chapter Nine to the lamps: the way down, what can still be put right, both puzzles, the gate, and the last post. */
async function descend(run, late) {
  const profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g; await ev(sceneHands); await ev(archiveHands); await ev(lastHands);
  const carried = await ev(async (late) => {
    game.startChapter(9, false); const d = game.state.data; Object.assign(d.flags, { chapter_nine_complete: true, fk_arrived: true, fk_held: true, king_fate: late ? 'judged' : 'daughter', m_choice: late ? 'accept' : 'refuse', thrale_freed: false, corin_saved: !late, with_idony: !late, with_corin: false, idony_told: late ? '' : 'forgiven', nan_settled: !late, gw_form_done: !late, archivist_fate: late ? 'slain' : 'spared', cat_fate: late ? 'saved' : 'lost', cat_with: late, cat_name: late ? 'Biscuit' : '', fk_promise: 'keep' });
    d.gold = 93; game.save(); if (late) { game.player.place(2000, 0, 90, 0); } game.toMenu(); await chapter('Ten'); await D.advance(0.3); const r = [await click('Bring my own Kael'), await click('Normal')]; pump.step = true; D.timing = 'perfect'; await D.advance(1); return { r, gold: game.state.data.gold, chapter: game.chapter, old: !!game.saves.load(9)?.flags.chapter_nine_complete };
  }, late);
  await ev(async () => { await pump(() => game.state.mode === 'dialogue' && !!document.querySelector('.dialogue.on button')); await D.advance(1); }); await shot('stair');
  const turned = await ev(async () => { const r = await pump(() => game.story.people.some((p) => p.id === 'ln_down_wren')); await D.advance(0.6); return r; }); await shot('turned');
  const inside = await ev(async () => { const r = await pump(() => game.state.mode === 'explore' && game.state.has('ln_arrived')); await D.advance(1); return { r, step: game.quests.step.id, cat: game.cityLife.withKael, ally: !!game.story.ally, people: game.story.people.map((p) => p.id), patrols: game.story.patrols.length, lamps: game.lastLife.lamps, side: game.state.has('ln_late_known'), text: D.log.join(' ') }; }); await shot('foot');
  check(run, 'arrive', 'Kael goes down with his own things, and his friends come after him', all(carried.r) && carried.gold === 93 && carried.chapter === 10 && carried.old && turned.ok && inside.r.ok && inside.step === 'ln_names' && inside.cat === late && inside.ally === !late && inside.people.includes('ln_wren') && inside.patrols === 4 && inside.side === late && !/[{}]/.test(inside.text), JSON.stringify({ carried, turned, inside: { ...inside, text: '' } }));

  const talks = await ev(async (late) => { const was = game.lastLife.lamps, out = []; for (const id of ['ln_wren', 'ln_brannoc', 'ln_maren', 'ln_hesper', 'ln_baker', ...(late ? ['idony'] : ['ln_hal', 'ln_keeper', 'corin'])]) { out.push(await meet(id, ['I forgive you', 'I am thinking'])); await pump(() => game.state.mode === 'explore', [], 60); } out.push(await act('ln_stair_chest')); return { out, was, now: game.lastLife.lamps }; }, late);
  const long = await ev(async (late) => { const w = await go(8000, -14, 27, 1.2); await pump(() => game.state.mode === 'explore', [], 100); await D.advance(0.5); const out = [w, await act('ln_ranks'), await meet('ln_pell', ['Sign it']), await act('ln_perrin')]; await pump(() => game.state.mode === 'explore', [], 60); return { out, lamps: game.lastLife.lamps }; }, late); await shot('long-room');
  check(run, 'friends', 'Everybody has something to say, and what was left undone can still be put right', all(talks.out) && all(long.out.slice(1)) && long.lamps - talks.was === (late ? 2 : 0), JSON.stringify({ talks, long }));

  const wall = await ev(async () => { const out = [await act('ln_wall')]; await pump(() => game.state.mode === 'explore', [], 60); game.camera.yaw = -1.2; await D.advance(0.4); return out; }); await shot('names');
  const names = await ev(async (late) => {
    const out = []; if (late) { for (const n of ['Osric', 'Elfled', 'Godwin', 'Bertha'].entries()) { out.push(await meet(`ln_who_${n[0]}`, [`You are ${n[1]}`])); await pump(() => game.state.mode === 'explore', [], 80); } }
    const wrong = !game.state.has('ln_names_done'), hints = await listen(3); let undone = true; if (late) { const r = game.lastLife.restart; r?.(); undone = !game.state.data.flags.ln_called_0; }
    for (const n of ['Godwin', 'Bertha', 'Osric', 'Elfled'].entries()) { out.push(await meet(`ln_who_${n[0]}`, [`You are ${n[1]}`])); await pump(() => game.state.mode === 'explore', [], 80); }
    const r = await pump(() => game.state.has('ln_names_done') && game.state.mode === 'explore'); await D.advance(0.5); return { out, wrong, hints, undone, r, step: game.quests.step.id, chest: await act('ln_names_chest') };
  }, late); await shot('named');
  check(run, 'names', 'Four people are given their names, and the swords help when they are asked', all(wall) && all(names.out) && names.wrong && names.undone && new Set(names.hints).size > 1 && names.r.ok && names.step === 'ln_bed' && names.chest === 'ok', JSON.stringify({ wall, names }));

  const room = await ev(async (late) => { const out = [await go(8021, -14, 38, 1)]; await pump(() => game.state.mode === 'explore', [], 60); out.push(await act('ln_scratches'), await act('ln_sampler')); const was = game.lastLife.lamps; out.push(await meet('ln_nan', ['two swords across', 'last evening', 'before he was King'])); await pump(() => game.state.mode === 'explore', [], 100); return { out, more: game.lastLife.lamps - was, said: game.state.has('ln_nan_name') }; }, late); await shot('two-beds');
  const bed = await ev(async () => { const out = [await act('ln_bed_candle'), await act('ln_bed_milk')], again = !game.state.data.flags.ln_evening, hints = await listen(3); for (const x of ['candle', 'book', 'basin', 'milk', 'boots']) { out.push(await act(`ln_bed_${x}`)); await D.advance(0.5); if (x === 'candle') window.dark = !game.lastLife.busy; } const r = await pump(() => game.state.has('ln_way_open') && game.state.mode === 'explore'); await D.advance(1); return { out, again, hints, r, step: game.quests.step.id, chest: await act('ln_bed_chest') }; }); await shot('evening');
  check(run, 'evening', 'The last evening is lived through again, and the gate opens', all(room.out.slice(1)) && room.more === (late ? 1 : 0) && room.said && all(bed.out) && bed.again && new Set(bed.hints).size > 1 && bed.r.ok && bed.step === 'ln_post' && bed.chest === 'ok', JSON.stringify({ room, bed }));

  const ford = await ev(async () => { const out = [await go(8021, -14, 56, 1.2)]; await pump(() => game.state.mode === 'explore', [], 100); out.push(await act('ln_ford_stone'), await act('ln_ford_chest'), await act('ln_long_chest')); await pump(() => game.state.mode === 'explore', [], 100); return { out, at: D.pos() }; }); await shot('ford');
  const down = await ev(async () => { pump.hold = true; const w = await D.walk(8000, -19, 80, 1); for (let i = 0; i < 5 && game.state.mode === 'explore'; i++) await go(8000, -19, 80, 1); await pump(() => game.state.mode === 'dialogue' && D.text().length > 10, [], 300); await D.advance(1.2); return { w, y: game.player.y, mode: game.state.mode }; }); await shot('knight');
  const fight = await ev(async () => { await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button')); await D.advance(1.3); const c = game.stage.current; return { who: c.enemies[0].def.name, status: c.rule.status(c), ally: !!c.ally }; }); await shot('knight-fight');
  const knelt = await ev(async () => { pump.hold = false; const r = await pump(() => game.state.mode === 'dialogue' && !game.stage.current && !!document.querySelector('.dialogue.on'), [], 3000); await D.advance(1); return r; }); await shot('knight-yields');
  const post = await ev(async () => { const r = await pump(() => game.state.has('ln_knight_down') && game.state.mode === 'explore'); await D.advance(0.5); const out = []; for (const id of ['ln_shields', 'ln_arms_chest', 'ln_cot_chest', 'ln_doorpost', 'ln_mug']) { out.push(await act(id)); await pump(() => game.state.mode === 'explore', [], 200); } for (const id of ['last_harness', 'candle_pommel', 'latch_guard', 'sea_shell']) game.inventory.equip(id); await D.advance(0.5); return { r, out, step: game.quests.step.id, name: game.state.has('ln_name_known') }; }); await shot('small-house');
  check(run, 'post', 'Sir Emeric yields in a fair fight, and a name is found on a mug', all(ford.out.slice(1)) && down.y === -19 && fight.who === 'Sir Emeric' && fight.ally === !late && knelt.ok && post.r.ok && all(post.out) && post.name && post.step === 'ln_lamps', JSON.stringify({ ford, down, fight, knelt, post }));

  const lamps = await ev(async () => { pump.step = true; await go(8000, -19, 121, 1); await pump(() => game.state.mode === 'dialogue' && D.text().length > 10, [], 100); await D.advance(1.4); }); await shot('lamps');
  const cards = await ev(async () => { const r = await pump(() => game.state.has('ln_lamps_seen') && game.state.mode === 'explore'); await D.advance(0.4); const out = [], read = []; for (const lit of [true, false]) { const o = game.lastLife.offers().find((x) => (x.prompt === 'Read the card on the lamp') === lit); if (!o) continue; out.push(await go(o.x, o.y, o.z, 1.1)); game.player.place(game.player.x, game.player.y, game.player.z, Math.atan2(o.x - game.player.x, o.z - game.player.z)); await D.advance(0.1); await D.press('KeyE'); await D.advance(0.3); read.push(D.text().slice(0, 160)); await pump(() => game.state.mode === 'explore', [], 60); } game.player.place(8000.8, -19, 118, 0); game.camera.yaw = Math.PI; game.camera.snap(); await D.advance(0.5); return { r, out, read, lit: game.lastLife.lamps, step: game.quests.step.id, hopeful: game.state.has('ln_hopeful') }; }); await shot('kael');
  check(run, 'lamps', 'Every lamp says what lit it, or what would have', cards.r.ok && cards.out.every((w) => w === 'arrived') && cards.read.some((t) => t.includes('A lamp, burning')) && (!late || cards.read.some((t) => t.includes('never lit'))) && cards.step === 'ln_king', JSON.stringify(cards));
  const map = await ev(async () => { await D.press(game.controls?.keys?.map ?? 'KeyM'); await D.advance(0.5); const on = !!document.querySelector('.map.on, .menu.on.map, .map-wrap.on, .map'); return on; }); await shot('map'); await ev(async () => { await D.press('KeyM'); await D.advance(0.3); });
  const kept = await ev(async () => { game.save(); const was = JSON.stringify(game.state.data.flags); game.toMenu(); const first = document.querySelector('.menu.on button')?.innerText; const r = await click('Continue Chapter Ten'); await D.advance(1); return { first, r, same: JSON.stringify(game.state.data.flags) === was, chapter: game.chapter, y: game.player.y, nine: game.saves.load(9)?.chapter }; });
  check(run, 'saved', 'The game is saved below, and Chapter Nine keeps its own save', kept.r === 'ok' && kept.same && kept.chapter === 10 && kept.y === -19 && kept.nine === 9, JSON.stringify({ kept, map }));
  if (!late) {
    const trips = await ev(async () => { const out = {}; for (const [name, n] of [['Ostrey', 9], ['Harrowmere', 1]]) { const up = await act('ln_up'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); const list = document.querySelector('.menu.on.travel')?.innerText.replace(/\n+/g, ' | '), r = [up, await click(name)]; await pump(() => game.state.mode === 'explore' && game.chapter === n, [], 100); await D.advance(1); const talks = []; for (const id of game.story.people.map((p) => p.id).filter((id) => id.startsWith('v_') && !id.startsWith('v_folk'))) { talks.push(await meet(id, [])); await pump(() => game.state.mode === 'explore', [], 80); } out[n] = { r, list, at: game.chapter, talks, step: game.quests.objective, king: game.cityLife.kings?.[3]?.model.root.isEnabled() }; const v = await act('travel_on'); await pump(() => !!document.querySelector('.menu.on.travel'), [], 60); out[n].back = [v, await click('Back to')]; await pump(() => game.state.mode === 'explore' && game.chapter === 10, [], 100); await D.advance(1); out[n].home = [game.chapter, Math.round(game.player.y), game.quests.step.id, game.story.people.length]; } return out; });
    check(run, 'travel', 'He can climb the stair, visit the places above, and come back', Object.entries(trips).every(([n, t]) => t.at === Number(n) && all(t.r) && all(t.talks) && all(t.back) && t.home[0] === 10 && t.home[1] === -14 && t.home[2] === 'ln_king') && trips[9].talks.length > 1 && !trips[9].king, JSON.stringify(trips));
  }
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}
const late = () => descend('late', true), early = () => descend('early', false);

/** The end of the story: `kind` is how kind Kael has been, `ends` which endings he chooses, one after another. */
async function lastStand(run, { kind, ends, cat, ally }) {
  const profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g; await ev(sceneHands); await ev(archiveHands); await ev(lastHands); await ev(filmWatch);
  const SAY = { free: ['You can go now, Wilf'], hold: ['I will hold the door'], crown: ['I will." And', 'pick up the crown'] }, CLOSE = { free: 'ln_h_sea', hold: 'ln_h_door', crown: 'ln_h_grave' };
  await ev(async ({ kind, cat, ally }) => {
    game.startChapter(10, false); const d = structuredClone(game.state.data); for (const f of ['ln_arrived', 'ln_wall_read', 'ln_names_met', 'ln_names_done', 'ln_bed_done', 'ln_way_open', 'ln_knight_down', 'ln_name_known', 'ln_lamps_seen', 'seen_ln_intro', 'seen_ln_see_lamps', 'seen_ln_see_post']) d.flags[f] = true;
    Object.assign(d.flags, kind ? { corin_saved: true, watch_called: true, m_choice: 'refuse', idony_told: 'forgiven', boy_home: true, u_choice: 'told', nan_settled: true, guard_fate: 'relieved', camp_dead: 'in', marshal_fate: 'spared', archivist_fate: 'spared', gw_form_done: true, smith_fate: 'forgiven', debt_met: true, king_fate: 'spared', gate_fate: 'named', rd_minnow: true } : { corin_saved: false, watch_called: false, m_choice: 'accept', idony_told: '', boy_home: false, boy_below: true, u_choice: 'kept', nan_settled: false, guard_fate: 'slain', camp_dead: 'out', marshal_fate: 'slain', archivist_fate: 'slain', gw_form_done: false, smith_fate: 'blamed', debt_met: false, king_fate: 'judged', gate_fate: 'slain', rd_minnow: false });
    Object.assign(d.flags, { with_idony: ally === 'idony', with_corin: ally === 'corin', cat_fate: cat ? 'saved' : 'lost', cat_with: cat, cat_name: cat ? 'Biscuit' : '' });
    game.begin(d); D.timing = 'perfect'; for (const id of ['last_harness', 'candle_pommel', 'latch_guard']) { game.inventory.add(id); game.inventory.equip(id); } game.inventory.add('potion', 5); game.player.place(8000, -19, 140, 0); game.world.sync(true); pump.step = true; await D.advance(1);
  }, { kind, cat, ally });
  await shot('hall');
  for (const [n, end] of ends.entries()) {
    const say = SAY[end], tag = (s) => (n ? `${end}-${s}` : s), before = await ev(() => ({ gold: game.state.data.gold, level: game.stats.level, met: game.state.has('ln_king_met'), chapter: game.chapter }));
    const met = await ev(async () => { window.filmsBefore = films.length; const w = await go(8000, -19, 143, 1.5), r = await act0('ln_king_go'); await pump(() => game.state.mode === 'dialogue' && D.text().length > 10, [], 200); await D.advance(1.5); return { w, r }; }); await shot(tag('king'));
    const boss = await ev(async () => { pump.hold = true; await pump(() => game.state.mode === 'combat' && !!document.querySelector('.combat.on .actions button')); await D.advance(1.3); const c = game.stage.current; return { who: c.enemies[0].def.name, name: c.actions().find((x) => x.id === 'name')?.label, ally: !!c.ally, meter: c.rule.meter.value }; }); await shot(tag('boss'));
    await ev(async () => { document.querySelector('.combat .actions button[data-action="name"]').click(); for (let i = 0; i < 26; i++) await D.advance(0.05); }); await shot(tag('boss-named'));
    const knelt = await ev(async (a) => { pump.hold = false; const r = await pump(() => game.state.mode === 'dialogue' && !game.stage.current && !!document.querySelector('.dialogue.on'), a, 4000); await D.advance(1); return r; }, say); await shot(tag('yields'));
    const asked = await ev(async (a) => { const r = await pump(() => document.querySelectorAll('.dialogue.on .choices button').length > 2, a); return { r, offered: [...document.querySelectorAll('.dialogue.on .choices button')].map((b) => b.innerText.slice(0, 60)) }; }, say); await shot(tag('choice'));
    const refused = kind || n ? null : await ev(async () => { await pump(() => game.state.has('ln_refused') && document.querySelectorAll('.dialogue.on .choices button').length > 1, ['You can go now, Wilf']); return { r: game.state.has('ln_refused'), left: document.querySelectorAll('.dialogue.on .choices button').length }; });
    const parts = []; for (const [i, t] of [2, 6.5, 11, 15].entries()) { parts.push((await ev(async ({ t, a }) => pump(() => game.cinema.playing && films.length > window.filmsBefore && films.at(-1).time > t, a), { t, a: say })).ok); await shot(tag(`film-${i + 1}`)); }
    const after = await ev(async (a) => { const r = await pump(() => !game.cinema.playing && D.text().length > 20, a); await D.advance(1.2); return r; }, say); await shot(tag('after'));
    const home = await ev(async (a) => { const r = await pump(() => game.chapter === 1 && game.state.mode === 'dialogue' && D.text().length > 10, a); await D.advance(1.2); return r; }, say); await shot(tag('dawn'));
    const walk = await ev(async (end) => { await pump(() => game.state.mode === 'explore'); await D.advance(0.5); const f = game.state.data.flags; return { end: f.last_end, complete: f.chapter_ten_complete, as: game.kael.look?.model ?? '', target: game.quests.target, story: game.state.data.chapter, saved: game.saves.load(10)?.flags.ln_home, film: films.at(-1), people: game.story.people.map((p) => p.id), hour: game.state.data.sky.hour }; }, end); await shot(tag('home'));
    check(run, `end-${end}`, `The First King yields, and the story ends: ${end}`, met.w === 'arrived' && met.r === 'ok' && !!boss.name && !boss.ally && knelt.ok && asked.r.ok && asked.offered.length === 3 && (!refused || (refused.r && refused.left === 2)) && all(parts.map((p) => (p ? 'ok' : 'no'))) && after.ok && home.ok && walk.end === end && walk.complete && walk.saved && walk.story === 10 && walk.film.captions === walk.film.all, JSON.stringify({ before, met, boss, knelt, asked, refused, parts, after, home, walk }));

    const said = await ev(async () => { const out = {}; for (const id of game.story.people.map((p) => p.id).filter((id) => id !== 'ln_perrin' && !id.startsWith('ln_dead'))) { const k = D.log.length; out[id] = `${await meet(id, [])} ${D.log.length - k}`; await pump(() => game.state.mode === 'explore', [], 80); } for (const id of ['ln_h_table', 'ln_h_table_2', 'ln_h_table_3']) { const i = D.find(id); if (i && game.story.available?.(i) !== false) { const r = await act(id); if (r === 'ok') out.table = 'ok 1'; } } const heard = await listen(1); return { out, heard }; }); await shot(tag('breakfast'));
    const close = await ev(async (id) => { const r = await act0(id); await pump(() => game.state.mode === 'dialogue' && D.text().length > 10, [], 100); await D.advance(1.5); return r; }, CLOSE[end]); await shot(tag('close'));
    const page = await ev(async () => { const r = await pump(() => !!document.querySelector('.menu.on.ending')); return { r, text: document.querySelector('.menu.on.ending')?.innerText.replace(/\n+/g, ' | ') ?? '', saved: game.saves.load(10)?.flags.ln_story_over }; }); await shot(tag('last-page'));
    check(run, `home-${end}`, 'Harrowmere wakes up, everybody has something to say, and the last page tells him what the lamps were', Object.values(said.out).every((t) => t.startsWith('ok') && !t.endsWith(' 0')) && said.out.table && said.heard.length && close === 'ok' && page.r.ok && page.saved && page.text.includes('The End') && page.text.includes(`Endings seen: ${n + 1} of 3`) && (kind ? page.text.includes('All sixteen lamps') && !page.text.includes('if things had gone') : page.text.includes('These would have been lit') && page.text.includes('two men of the west watch')), JSON.stringify({ said, close, page }));
    if (n < ends.length - 1) { const back = await ev(async () => { const r = await click('Stand before him again'); await pump(() => game.state.mode === 'explore', [], 100); await D.advance(1); return { r, chapter: game.chapter, home: game.state.has('ln_home'), end: game.state.data.flags.last_end ?? null, y: game.player.y, gold: game.state.data.gold, level: game.stats.level, look: game.kael.look?.model ?? '' }; }); await shot(`again-${n + 1}`); check(run, `again-${n + 1}`, 'He can stand before the First King again, as he was', back.r === 'ok' && back.chapter === 10 && !back.home && !back.end && back.y === -19 && back.gold === before.gold && back.level === before.level, JSON.stringify({ before, back })); }
  }
  const stay = await ev(async () => { await click('Stay in Harrowmere'); await pump(() => game.state.mode === 'explore', [], 80); await D.advance(1); const out = [await meet('ln_maren', [])]; await pump(() => game.state.mode === 'explore', [], 80); const r = await act0('ln_h_again'); await pump(() => !!document.querySelector('.menu.on.ending'), [], 80); out.push(r, await click('Stay in Harrowmere')); await D.advance(0.5); game.save(); game.toMenu(); const first = document.querySelector('.menu.on button')?.innerText; out.push(await click('Continue Chapter Ten')); await D.advance(1); return { out, first, chapter: game.chapter, story: game.state.data.chapter, over: game.state.has('ln_story_over'), objective: game.quests.objective, people: game.story.people.length }; }); await shot('stay');
  check(run, 'stay', 'He can stay, look back at how it ended, and come back another day', all(stay.out) && stay.chapter === 1 && stay.story === 10 && stay.over && /end of the story/.test(stay.objective) && stay.people > 4, JSON.stringify(stay));
  check(run, 20, 'No critical errors', !errors.some((e) => e.startsWith(`[${run}]`)));
  await g.context.close(); rmSync(profile, { recursive: true, force: true });
}
const freed = () => lastStand('freed', { kind: true, ends: ['free', 'hold'], cat: true, ally: 'idony' }), held = () => lastStand('held', { kind: true, ends: ['hold', 'crown', 'free'], cat: false, ally: null }), crowned = () => lastStand('crowned', { kind: false, ends: ['crown'], cat: true, ally: 'idony' });

function lastHands() {
  /** In the last fight, he says a name as soon as he can, as the game advises. */
  const plain = P.boss; P.boss = (c, ids) => (ids.includes('name') && c.player.stats.health > c.player.stats.maxHealth * 0.45 ? 'name' : plain(c, ids));
  /** Walks to something and uses it, without answering what is said. */
  window.act0 = async (id) => { const i = D.find(id), w = await go(...i.at, (i.radius ?? 2) * 0.58); if (w !== 'arrived') return `${id}: ${w}`; game.player.place(game.player.x, game.player.y, game.player.z, Math.atan2(i.at[0] - game.player.x, i.at[2] - game.player.z)); await D.advance(0.1); const p = document.querySelector('.prompt.on')?.innerText ?? ''; if (!p.includes(i.prompt)) return `${id}: prompt was "${p}"`; await D.press('KeyE'); await D.advance(0.2); return 'ok'; };
}

function fallenHands() {
  /** Before the King, he says what is true when the crown is tight, as the game advises. */
  const plain = P.boss; P.boss = (c, ids) => (ids.includes('eclipse') && c.enemies.length > 1 && !c.enemies.some((_, n) => c.canBreak(n)) ? 'eclipse' : ids.includes('tell') && c.rule.meter.value > 1 && c.player.stats.health > c.player.stats.maxHealth * 0.45 ? 'tell' : plain(c, ids));
  const use = async (o, near = 0.6) => { const w = await go(o.x, 0, o.z, near); if (w !== 'arrived') return w; game.player.place(game.player.x, 0, game.player.z, Math.atan2(o.x - game.player.x, o.z - game.player.z)); await D.advance(0.1); const p = document.querySelector('.prompt.on')?.innerText ?? ''; if (!p.includes(o.prompt)) return `prompt was "${p}" and not "${o.prompt}"`; await D.press('KeyE'); await D.advance(0.3); return 'ok'; };
  /** Uses the n-th of the baker's tables. */
  window.loaf = async (i) => { const o = game.fallenLife.offers()[i]; return o ? use(o) : `no table ${i}`; };
  /** The next two loaves to change. The right order is the one that the unit tests check against the rules. */
  window.nextLoaf = () => { const right = ['dead', 'sixty', 'harrowmere', 'camp', 'bakers'], now = (game.state.data.flags.fk_posting || 'bakers,dead,camp,harrowmere,sixty').split(','), i = now.findIndex((c, k) => c !== right[k]); return [i, now.indexOf(right[i])]; };
  window.taper = async () => { const o = game.fallenLife.offers().find((x) => x.prompt === 'Light the lamp'); return o ? use(o, 1) : 'no lamp left'; };
  window.seek = async (name) => { const o = game.fallenLife.offers().find((x) => x.prompt.toLowerCase().includes(name.toLowerCase())); return o ? use(o, 0.9) : `nowhere called ${name}`; };
}

function quietHands() {
  const use = async (o) => { const w = await go(o.x, 0, o.z, 0.8); if (w !== 'arrived') return w; game.player.place(game.player.x, 0, game.player.z, Math.atan2(o.x - game.player.x, o.z - game.player.z)); await D.advance(0.1); const p = document.querySelector('.prompt.on')?.innerText ?? ''; if (!p.includes(o.prompt)) return `prompt was "${p}" and not "${o.prompt}"`; await D.press('KeyE'); return 'ok'; };
  /** Rows over with the dog, the sheep or the barley, or alone, and waits until he has landed. */
  window.ferry = async (who) => { const o = game.quietLife.offers().find((x) => x.prompt.includes(who)); if (!o) return `nobody to take: ${who}`; const r = await use(o); await D.advance(0.3); await pump(() => game.state.mode === 'explore', [], 200); await D.advance(0.3); return r; };
  /** Asks the soldier at one place in the rank to change with the next. */
  window.place = async (i) => { const o = game.quietLife.offers().find((x) => Math.abs(x.x - RANK_X(i)) < 0.1 && x.z > 20); if (!o) return `nobody at ${i}`; const r = await use(o); await D.advance(1.6); return r; };
  window.RANK_X = (i) => [...game.quietLife.offers()].filter((o) => o.z > 20).map((o) => o.x).sort((a, b) => a - b)[i];
  /** The right order, which the unit tests check against the rules. */
  const RIGHT = ['nell', 'hobb', 'dunn', 'ferris', 'ansel']; window.nextInRank = () => { const r = (game.state.data.flags.rd_rank_at || 'ansel,hobb,ferris,nell,dunn').split(','); return r.findIndex((s, i) => i < 4 && RIGHT.indexOf(s) > RIGHT.indexOf(r[i + 1])); };
  /** Walks up to somebody and begins to talk, without answering. */
  window.meetStart = async (id) => { const p = game.story.people.find((q) => q.id === id)?.actor; if (!p) return `no ${id}`; await go(p.x, 0, p.z, 1.5); game.player.place(game.player.x, game.player.y, game.player.z, Math.atan2(p.x - game.player.x, p.z - game.player.z)); await D.advance(0.1); await D.press('KeyE'); await D.advance(0.3); return game.state.mode === 'dialogue' ? 'ok' : game.state.mode; };
}

function moorHands() {
  /** The one way over the Moss, and the middle of each tussock. The unit tests check it against the rules. */
  window.MOSSWAY = [{col:1,row:0},{col:1,row:1},{col:2,row:1},{col:3,row:1},{col:3,row:2},{col:3,row:3},{col:2,row:3},{col:1,row:3},{col:1,row:4},{col:2,row:4},{col:2,row:5}]; window.tussock = ({ col, row }) => ({ x: 5994 + (col + 0.5) * 2.4, z: -8 + (row + 0.5) * 2.4 });
  /** Moves one of the three weights `n` times. */
  window.weights = async (i, n) => { for (let k = 0; k < n; k++) { const o = game.moorLife.offers()[i]; if (!o) return `no weight ${i}`; const w = await go(o.x, 0, o.z, 0.6); if (w !== 'arrived') return `${i}: ${w}`; const p = document.querySelector('.prompt.on')?.innerText ?? ''; if (!/^\S*\s*The (nine|three|one) is/i.test(p)) return `${i}: prompt was ${p}`; await D.press('KeyE'); await D.advance(0.4); } return 'ok'; };
}
function archiveHands() {
  /** Uses the n-th of the things on offer whose prompt matches: a letter on a clip, or a wheel. */
  window.offer = async (match, n) => { const all = game.archiveLife.offers(), i = all[n]; if (!i) return `no offer ${n}`; const w = await go(i.x, i.y, i.z, 0.7); if (w !== 'arrived') return `${n}: ${w}`; game.player.place(i.x, game.player.y, i.z - 0.35, 0); await D.advance(0.1); const p = document.querySelector('.prompt.on')?.innerText ?? ''; if (!match.test(p)) return `${n}: prompt was ${p}`; await D.press('KeyE'); await D.advance(0.3); return 'ok'; };
  /** Listens to the swords, and says what they said. */
  window.listen = async (times) => { const said = [], think = game.hud.think.bind(game.hud); game.hud.think = (t, ...a) => { said.push(t); return think(t, ...a); }; for (let i = 0; i < times; i++) { await D.press('KeyF'); await D.advance(2.7); } game.hud.think = think; return said; };
}
/** The great conversations are filmed. Whether they are watched or skipped, everything must be handed back as it was found. */
async function scenes() {
  const run = 'scenes', profile = mkdtempSync(join(tmpdir(), 'souls-')), g = await open(run, profile), { ev, shot } = g;
  const first = await ev(async () => { game.startNew(); await D.advance(1); const d = game.director, el = document.querySelector('.directed'), up = { shown: !!d.filming, words: el.innerText, mode: game.state.mode }, from = D.pos();
    D.key('keydown', 'KeyW'); await D.advance(1.5); D.key('keyup', 'KeyW'); const to = D.pos(); return { ...up, after: d.filming, on: el.classList.contains('on'), walked: Math.hypot(to[0] - from[0], to[2] - from[2]) }; });
  check(run, 'opening', 'A chapter opens on a picture with its name, and the first step that Kael takes ends it', first.shown && /chapter one/i.test(first.words) && first.mode === 'explore' && !first.after && !first.on && first.walked > 1, JSON.stringify(first));

  // The same scene three times: watched to the end, skipped at the first line, and left for the main menu in the middle.
  const film = (how) => ev(async (how) => {
    game.startChapter(1, false); game.director.clear(); Object.assign(game.state.data.flags, { corin_fate: 'saved', corin_saved: true }); const seen = new Set(), before = JSON.stringify(game.state.data.flags);
    let over = false; game.playScene(() => game.dialogue.run('prophecy')).then(() => { over = true; });
    for (let i = 0; i < 400 && !over; i++) {
      await D.advance(0.4); await D.real(0); const c = game.camera.camera; const q = game.player; if (game.director.filming) seen.add((c.position.x - q.x) * Math.sin(q.yaw) + (c.position.z - q.z) * Math.cos(q.yaw) > 0 ? 'his face' : 'his back');
      if (i === 3 && how === 'left') { game.toMenu(); break; } if (i === 3 && how === 'skipped') D.tap('KeyX'); else if (i > 3) [...document.querySelectorAll('.dialogue.on .choices button')].at(-1)?.click();
    }
    await D.advance(1.5); const p = game.player, c = game.camera.camera.position;
    return { how, over, places: [...seen], filming: game.director.filming, bars: document.querySelector('.directed').classList.contains('on'), mood: game.world.atmosphere.mood, mode: game.state.mode, near: Math.hypot(c.x - p.x, c.z - p.z) < 8 && Math.abs(game.camera.camera.fov - 0.95) < 0.001, lens: game.camera.camera.fov, flags: JSON.stringify(game.state.data.flags), before };
  }, how);
  const watched = await film('watched'); await shot('after-a-scene'); const skipped = await film('skipped');
  check(run, 'watched', 'A great conversation shows Kael\'s back and then his face, and afterwards the camera is behind Kael again', watched.over && watched.places.length === 2 && !watched.filming && !watched.bars && watched.mood === null && watched.mode === 'explore' && watched.near, JSON.stringify(watched));
  check(run, 'skipped', 'Skipping it leaves the same story, and hands back the camera, the light and the player', skipped.over && !skipped.filming && !skipped.bars && skipped.mood === null && skipped.mode === 'explore' && skipped.near && skipped.flags === watched.flags, JSON.stringify(skipped));
  // A fault in the filming, made on purpose, must cost only the pictures.
  await ev(() => { window.said = 0; window.loud = console.error; console.error = () => { said++; }; game.director.subject = () => { throw new Error('made on purpose'); }; });
  const broken = await film('watched'); const told = await ev(() => { console.error = loud; delete game.director.subject; return said; });
  check(run, 'fault', 'If the filming fails, the conversation goes on without it and the story is the same', told > 0 && broken.over && !broken.filming && !broken.bars && broken.mood === null && broken.mode === 'explore' && broken.near && broken.flags === watched.flags, JSON.stringify({ told, broken }));
  const left = await film('left');
  const again = await ev(async () => { const now = { filming: game.director.filming, mood: game.world.atmosphere.mood }; game.startChapter(4, false); await D.advance(0.5); return { ...now, mode: game.state.mode, chapter: game.chapter }; });
  check(run, 'left', 'Leaving for the main menu in the middle of a scene drops it, and another chapter can begin', !left.bars && !again.filming && again.mood === null && again.chapter === 4, JSON.stringify({ left, again }));
}
/** Notes each closing scene: how long it ran, and whether every caption was shown. */
function filmWatch() {
  window.films = []; let request = null, said = null; const play = game.cinema.update.bind(game.cinema);
  game.cinema.update = (dt) => { play(dt); const now = game.cinema.showing; if (!now || now.ending) return; if (now.request !== request) { request = now.request; films.push({ time: 0, seconds: request.film.seconds, captions: 0, all: request.film.captions.length }); } const f = films.at(-1); f.time = now.time; const c = document.querySelector('.cinema.speaking .film-words')?.innerText; if (c && c !== said) f.captions++; said = c; };
}

const only = process.argv[2], runs = { saved, defeated, side, features, pad, quiet, building, crossing, mountain, fortress, finale, city, under, beneath, camp, dawn, ashes, island, archive, ink, wax, dark, bright, sunny, moth, lamp, lace, served, duel, stood, guest, relief, home, stranger, judged, spared, daughter, late, early, freed, held, crowned, weather, scenes };
const done = await Promise.allSettled(Object.entries(runs).filter(([k]) => !only || k === only).map(([, f]) => f()));
done.forEach((d) => { if (d.status === 'rejected') errors.push(String(d.reason?.stack ?? d.reason).slice(0, 900)); });
await server?.close?.(); server?.httpServer?.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed. ${errors.length} errors.`); errors.forEach((e) => console.log(e));
process.exit(failed || errors.length ? 1 : 0);
