/**
 * Plays the ten chapters for two in two real browsers, with the real server between them. The second browser joins through
 * this computer's network address, as the other Mac would. Kael's page is played by the test, and Umbra's plays along.
 *
 *   npm run build:all && node tests/e2e/twins.mjs one     (or halls, mend, mouse: one at a time)
 *
 * Options: SHOTS=folder saves screenshots.
 */
import { a, alike, b, begin, button, check, dress, errors, ev, finish, halt, lan, pause, results, serve, she, shot, state, until } from './two.mjs';

const all = (list) => list.every((r) => r === 'ok'), bad = (list) => list.filter((r) => r !== 'ok').join('; ');
/** Goes on from a later place, by setting what has happened before. Everything set is a deed, so that both learn it. */
const jump = async (flags, x, y, z) => { await ev(async ([flags, x, y, z]) => { for (const f of flags) game.state.set(f); await D.settled(); game.player.place(x, y, z, 0); game.camera.snap(); await D.advance(0.5); }, [flags, x, y, z]); await b.evaluate(() => { game.goToFriend(); return D.advance(0.5); }); };

const RUNS = {
  async one() {
    await until(a, 'lobby', () => !!document.querySelector('[data-hero]')); await shot(a, '01-lobby');
    check('Both are in one session, the second through the network address', (await ev(() => wire.slot)) === 0 && (await b.evaluate(() => wire.slot)) === 1 && (await ev(() => wire.welcome.addresses[0])).includes(lan), lan);
    await b.locator('[data-hero=Kael]').click(); await until(b, 'exchange', () => wire.slot === 0); await a.locator('[data-hero=Kael]').click(); await until(a, 'exchange back', () => wire.slot === 0); check('Heroes can be exchanged', await b.evaluate(() => wire.slot) === 1);
    await begin(1); await ev(() => D.advance(1.5)); await shot(a, '02-gate-kael'); await shot(b, '02-gate-umbra');
    const v = await Promise.all([a, b].map((p) => p.evaluate(async () => { D.alone = true; const w = game.walkers[game.slot], z = w.z; D.key('keydown', 'KeyW'); await D.advance(1.5); D.key('keyup', 'KeyW'); await D.advance(1.2); return [w.z - z, ...game.walkers.map((x) => x.z)]; })));
    check('Both walk at the same moment, and each sees the other where they are', v[0][0] > 1.5 && v[1][0] > 1.5 && Math.abs(v[0][1] - v[1][1]) < 0.3 && Math.abs(v[0][2] - v[1][2]) < 0.3, JSON.stringify(v)); await b.evaluate(() => { D.alone = false; });
    const finds = await ev(async () => { const r = [await go(0, 0, -7)]; if (r[0] === 'arrived') r[0] = 'ok'; for (const id of ['decree', 'statue', 'well', 'anvil', 'ledger']) r.push(await act(id)); return r; }); check('Kael finds and reads things, and both read them', all(finds), bad(finds)); await alike('after the first finds');
    const hers = await she(async () => { const r = []; for (const id of ['barn_sacks', 'farm_chest']) r.push(await act(id)); return r; }); check('Umbra finds things too, for both', all(hers) && await ev(() => game.inventory.has('brigandine')), bad(hers)); await alike('after her finds');
    const people = await ev(async () => [await act('cellar', ['pry bar']), await meet('maren', ['still warm', 'about the dead', 'food ration', 'Look after']), await meet('brannoc', ['desert', 'healing potion', 'more of you', 'Whistle'])]); check('Conversations are shared', all(people), bad(people)); await shot(b, '03-square-umbra'); await alike('after the conversations');
    const at = await ev(async () => D.walk(0, 0, 22)); await ev(() => D.settled()); await pause(300); await shot(a, '04-corin-kael'); await shot(b, '04-corin-umbra');
    await ev(() => D.talk(['too late for you', 'Wren is alive'])); check('The first great meeting turns into a fight', await until(a, 'fight', () => game.state.mode === 'combat'), at); await ev(() => D.advance(2)); await shot(a, '05-fight-kael'); await shot(b, '05-fight-umbra');
    const f = await ev(() => settle('merciful')); check('He can be saved by two', await ev(() => game.state.has('corin_saved')), JSON.stringify(f)); await alike('after the fight');
    const altar = await ev(async () => { const r = [await act('journal'), await act('rune_crown')]; for (const s of ['sun', 'moon', 'blades']) r.push(await act(`rune_${s}`)); await D.advance(4); return { r, open: game.state.has('altar_open') }; }); check('The signs over the crypt need the hand of each, and then both', all(altar.r) && altar.open, bad(altar.r)); await alike('at the altar');
  },
  async halls() { await begin(1); await jump(['corin_resolved', 'corin_lost', 'altar_open', 'entered_underground'], -14, -7, 42); await sanctuary(); },
  /** What goes wrong at home: a page is refreshed, the line breaks, the host is restarted, both press at once, one pauses. */
  async mend() {
    await begin(1); const got = await ev(async () => [await go(0, 0, -7), await act('decree')]); check('A thing is found', got[1] === 'ok', got.join()); await ev(() => D.advance(3)); await ev(() => game.save()); await pause(500);
    await b.reload(); await dress(b); check('A refreshed page comes back into the same game, without any question', await until(b, 'back in the game', () => pact.epoch === 2 && game.state.mode === 'explore' && wire.playing) && await until(a, 'loaded again', () => pact.epoch === 2 && wire.playing), `Umbra ${await b.evaluate(() => wire.slot)}`);
    void b.evaluate(() => { void D.playAlong(); }); await ev(() => D.advance(0.5)); await alike('after a refresh'); check('What was found is still there, and they stand where they stood', await b.evaluate(() => game.inventory.has('decree') && Math.hypot(game.walkers[0].x, game.walkers[0].z + 9) < 6 && game.together(12)), JSON.stringify(await b.evaluate(() => D.pos())));
    await b.evaluate(() => { for (const m of [{ t: 'vote', epoch: pact.epoch }, { t: 'deed', epoch: pact.epoch }, { t: 'plan' }, { t: 'nonsense' }, {}, 7, 'x', null, []]) wire.say(m); }); await pause(800);
    check('Messages that make no sense do not stop the host', await ev(() => wire.playing && wire.status === 'on') && await b.evaluate(() => wire.playing && wire.status === 'on')); await alike('after messages that make no sense');
    await b.evaluate(() => wire.cut()); check('A broken line mends itself', await until(b, 'mended', () => pact.epoch === 3 && wire.playing)); await alike('after a broken line');
    await ev(() => go(-4.8, 0, -6.6, 0.5)); await b.evaluate(() => { game.walkers[1].place(-3.6, 0, -7.2, 0); }); await pause(400); await b.evaluate(() => { D.alone = true; });
    const n = await Promise.all([a, b].map((p) => p.evaluate(async () => { let n = 0; const read = game.dialogueUI.read.bind(game.dialogueUI); game.dialogueUI.read = (...x) => { n++; return read(...x); }; await D.advance(0.3); D.tap('KeyE'); await D.real(700); const text = document.querySelector('.paper-wrap.on')?.innerText ?? ''; return { n, text: text.slice(0, 20) }; }))); await b.evaluate(() => { D.alone = false; }); await ev(() => D.talk()); await ev(() => D.settled(300));
    check('Both press at the same moment, and it happens once', n.every((x) => x.n === 1 && x.text) && n[0].text === n[1].text && await ev(() => game.state.mode === 'explore'), JSON.stringify(n)); await alike('after both have pressed');
    await b.evaluate(() => game.pause()); check('One pauses, and both stand still', await until(a, 'pause', () => document.querySelector('.menu.coop.on h1')?.innerText.toLowerCase().includes('paused') && !wire.playing)); await shot(a, '10-friend-paused'); await shot(b, '11-paused'); await button(b, 'Go back to the last saved game'); await until(a, 'asked', () => wire.friend.back); await button(a, 'Open the pause page'); await button(a, 'Go back to the last saved game');
    check('Both can go back to the last saved game', await until(a, 'back', () => pact.epoch === 4 && wire.playing) && await until(b, 'back', () => pact.epoch === 4 && wire.playing)); await alike('after going back');
    await ev(() => game.save()); await pause(800); await halt(); check('Without the host both are told', await until(a, 'lost', () => wire.status === 'lost') && await until(b, 'lost', () => wire.status === 'lost')); await shot(b, '12-lost'); await serve();
       for (const p of [a, b]) await until(p, 'lobby again', () => wire.status === 'on' && !!document.querySelector('.menu.coop.on button.first'));
    // Pressed by the page itself: the clock of these tests runs so fast that Playwright's own scrolling and its click fall out of step.
    const press = (p) => p.evaluate(() => { const x = document.querySelector('.menu.on button.first'), r = x.getBoundingClientRect(); if (document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== x) throw new Error('Something covers the first button'); x.click(); });
    await press(a); await until(b, 'ready', () => wire.friend.ready); await press(b);
    check('After the host is back, the story goes on from the disk', await until(a, 'again', () => pact.epoch === 1 && wire.playing && game.state.mode === 'explore') && await b.evaluate(() => game.inventory.has('decree') && wire.slot === 1)); await alike('after a restart of the host');
  },
  /** The mouse, on an ordinary page. Playwright's own questions count as something the player did, and then the browser never refuses the mouse. So these do not. */
  async mouse() {
    await begin(1); await ev(() => D.advance(2)); await ev(() => D.talk()); await ev(() => game.save()); await pause(500);
    const quiet = await b.context().newCDPSession(b), look = async () => JSON.parse((await quiet.send('Runtime.evaluate', { returnByValue: true, userGesture: false, expression: `JSON.stringify({ on: !!window.wire?.playing && game.state.mode === 'explore', yaw: window.game?.camera.yaw, held: !!document.pointerLockElement, note: !!document.querySelector('.look-hint.on') })` })).result.value);
    const sweep = async () => { const { yaw } = await look(); await b.mouse.move(400, 300); for (let i = 1; i <= 10; i++) await b.mouse.move(400 + i * 15, 300); await pause(400); return (await look()).yaw - yaw; };
    const comeBack = async () => { await b.reload(); for (let i = 0; i < 300 && !(await look().catch(() => ({}))).on; i++) await pause(200); await pause(800); };
    await comeBack(); const refused = await look(), free = await sweep(); check('Without the mouse the game says so, and the view turns all the same', !refused.held && refused.note && Math.abs(free) > 0.1, JSON.stringify({ ...refused, free }));
    await b.mouse.click(640, 300); await pause(800); for (let i = 0; i < 20 && (await look()).note; i++) await pause(200); const clicked = await look(), held = await sweep(); check('A click on the game captures the mouse', clicked.held && !clicked.note && Math.abs(held) > 0.1, JSON.stringify({ ...clicked, turned: held }));
    await comeBack(); const before = await look(); await b.keyboard.press('w'); await pause(800); for (let i = 0; i < 20 && (await look()).note; i++) await pause(200); const pressed = await look(); check('So does the first key', !before.held && pressed.held && !pressed.note, JSON.stringify({ before, pressed }));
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
try { for (const name of wanted.length ? wanted.slice(0, 1) : ['one']) { console.log(`\n--- ${name}`); await RUNS[name](); } } catch (e) { check('the run went to its end', false, e.stack); for (const p of [a, b]) console.log(JSON.stringify(await state(p).catch(String))); }
check('No errors, and nothing had to be put right', !errors.length && !(await ev(() => game.mended.length)), errors.slice(0, 6).join('\n')); console.log(`\n${results.filter(Boolean).length} of ${results.length} checks passed`); if (results.includes(false)) code = 1;
await finish(); process.exit(code);
