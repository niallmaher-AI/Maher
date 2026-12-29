/**
 * Added after driver.js on both pages of the ten chapters for two. The one-player driver moves the clock by itself. With two
 * browsers that would leave one behind, so here each page runs at its own steady pace, several times faster than life, and the
 * helpers of driver.js wait for it. The second page can also play by itself: it follows, agrees, fights, and stands on plates.
 */
(() => {
  const D = window.D, g = D.g, DT = 1 / 30, SPEED = 5; let clock = 0; const waiting = [];
  const channel = new MessageChannel(), yielded = []; channel.port1.onmessage = () => yielded.shift()?.(); const breathe = () => new Promise((r) => { yielded.push(r); channel.port2.postMessage(0); });
  D.errors = []; D.halt = false;
  (async () => {
    let next = performance.now();
    for (;;) {
      if (D.halt) { await D.real(20); continue; }
      D.steer?.(); g.update(DT); D.react(DT); if (wire.playing || !wire.room.epoch) clock += DT; for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].at <= clock) waiting.splice(i, 1)[0].go();
      next = Math.max(next + DT * 1000 / SPEED, performance.now() - 40); await breathe(); for (let rest = next - performance.now(); rest > 0; rest = next - performance.now()) await (rest > 3 ? D.real(rest - 1) : breathe());
    }
  })();
  D.advance = (seconds) => new Promise((go) => waiting.push({ at: clock + seconds, go }));
  /** Everything that has been asked for has been carried out, or a scene has begun. */
  D.settled = async (wait = 500) => { const busy = () => g.deed || pact.queue.length || [...g.asked.values()].some((at) => performance.now() - at < 1500), t = performance.now(); while (!busy() && g.state.mode === 'explore' && performance.now() - t < wait) await D.real(10); while (busy() && g.state.mode === 'explore' && performance.now() - t < 8000) await D.real(10); };
  /** The friend comes, and this page has heard of it. Positions travel in real time, which here is shorter than the game's. */
  D.beside = async (metres) => { for (let n = 0; n < 8; n++) { await D.friend(() => { game.goToFriend(); }); for (let i = 0; i < 15; i++) { if (g.together(metres * 0.8)) return D.real(120); await D.real(20); } } };
  D.press = async (code, k) => {
    const o = code === 'KeyE' && g.state.mode === 'explore' ? g.story.nearest() : null, gate = o && gateOf(g, o.key), other = g.slot ? 0 : 1, p = g.walkers[g.slot];
    // If it takes the other one, they come here and do it, or stand beside.
    if (gate?.only === other) { await D.friend(async (x, y, z, yaw) => { D.busy = true; game.walkers[game.slot].place(x, y, z, yaw); await D.advance(0.3); D.tap('KeyE'); await D.settled(); }, p.x, p.y, p.z, p.yaw); await D.settled(300); return; }
    if (gate?.near) await D.beside(gate.near);
    D.tap(code, k); await (code === 'KeyE' ? D.settled() : D.advance(DT * 2)); await D.real(0);
  };
  D.answered = async (button) => { const t = performance.now(); while (button.isConnected && performance.now() - t < 15000 && D.offers().includes(button)) await D.real(15); };
  D.offers = () => [...document.querySelectorAll('.dialogue.on .choices button, .paper-wrap.on button')];
  /** Before a scene or a fight the two are brought together, which takes a moment. */
  D.begun = async () => { for (let n = 0; n < 150 && g.state.mode === 'dialogue' && !D.offers().length; n++) await D.real(20); };
  D.walk = async (tx, ty, tz, near = 0.8, sprint = true, tries = 4) => {
    const p = g.walkers[g.slot], path = D.route(tx, ty, tz, near) ?? D.route(tx, ty, tz, near * 1.6); if (!path) return 'no route'; let i = 0, stuck = 0, last = [p.x, p.z], result = 'arrived';
    D.steer = () => { while (i < path.length - 1 && Math.hypot(path[i][0] - p.x, path[i][1] - p.z) < 0.45) i++; const [x, z] = path[i]; g.camera.yaw = Math.atan2(x - p.x, z - p.z); };
    D.steer(); D.key('keydown', 'KeyW'); if (sprint) D.key('keydown', 'ShiftLeft');
    for (let n = 0; n < 9000; n++) { const [x, z] = path[i]; if (i === path.length - 1 && Math.hypot(x - p.x, z - p.z) < 0.4) break; await D.advance(DT); if (g.state.mode !== 'explore') { await D.begun(); result = g.state.mode; break; } if (n % 30 === 29) { if (Math.hypot(p.x - last[0], p.z - last[1]) < 0.3) stuck++; last = [p.x, p.z]; if (stuck > 1) { result = 'stuck'; break; } } }
    D.steer = null; D.key('keyup', 'KeyW'); D.key('keyup', 'ShiftLeft'); return result === 'stuck' && tries > 0 ? D.walk(tx, ty, tz, near, false, tries - 1) : result;
  };

  // --- Fighting ------------------------------------------------------------------
  D.policy = 'plain'; const asked = new Set();
  D.chooseIn = () => {
    const c = g.stage.current, box = document.querySelector('.combat.on .actions:not(.waiting)'); if (!c || !box?.querySelector('button')) return false; const joint = g.slot === 1 && box.querySelector('button.asked:not(.chosen):not(.blocked)'); if (joint) { joint.click(); return true; } const mark = `${pact.epoch} ${c.round} ${D.fights}`; if (D.last === c && D.lastRound === c.round) return false;
    const list = c.choices(g.slot), ids = list.filter((a) => !a.blocked).map((a) => a.id); if (!ids.length) return false; D.last = c; D.lastRound = c.round; asked.add(mark);
    const mine = g.heroes[g.slot], view = new Proxy(c, { get: (t, k) => (k === 'player' ? mine : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) }), wish = D.policy === 'merciful' || D.policy === 'ruthless' ? P[D.policy](view, ids) : ids.includes('help') ? 'help' : ids.includes('twin') ? 'twin' : P[D.policy](view, ids), id = ids.includes(wish) ? wish : D.policy === 'merciful' ? 'defend' : 'attack';
    (D.used ??= new Set()).add(id); box.querySelector(`button[data-action="${id}"]`).click(); return true;
  };
  D.fight = async () => {
    let turns = 0; D.used = new Set(); for (let n = 0; n < 4000 && (g.state.mode === 'combat' || g.stage.current); n++) { const paper = document.querySelector('.paper-wrap.on button'); if (paper) { await D.real(130); paper.click(); await D.real(30); continue; } if (D.chooseIn()) turns++; await D.real(15); }
    return { turns, used: [...D.used], health: g.stats.health, other: g.heroes[g.slot ? 0 : 1].stats.health };
  };

  // --- One page asks the other ------------------------------------------------------
  const say = (m) => g.tellFriend({ k: 'test', ...m }), hear = wire.onTell; let answers = 0; const replies = new Map();
  wire.onTell = (m) => {
    if (m.t !== 'peer' || m.m?.k !== 'test') return hear(m); const q = m.m; if (q.reply !== undefined) { replies.get(q.reply)?.(q.result); replies.delete(q.reply); return; }
    void (async () => { let result; D.busy = true; const was = D.alone; try { result = await (q.f ? new Function(`return (${q.f})`)()(...(q.a ?? [])) : null); } catch (e) { result = `error: ${e.message}`; } D.busy = !!D.held; D.alone = was; say({ reply: q.id, result }); })();
  };
  /** Runs something on the friend's page, and brings back the answer. */
  D.friend = (f, ...a) => new Promise((r) => { const id = ++answers; replies.set(id, r); say({ id, f: String(f), a }); });
  D.hold = (at) => D.friend(async (x, y, z) => { D.held = true; const p = game.walkers[game.slot]; if (Math.hypot(p.x - x, p.z - z) > 0.8) { const r = await D.walk(x, y, z, 0.5); if (r !== 'arrived') return r; } await D.advance(0.4); return 'ok'; }, ...at);
  D.release = () => D.friend(() => { D.held = false; return 'ok'; });

  const use = D.use; D.use = async (id, answers) => {
    await D.settled(0);
    const gate = gateOf(g, `i:${id}`), other = g.slot ? 0 : 1; if (gate?.hold && gate.only !== undefined && gate.only !== g.slot) { const r = await D.walk(...gate.hold.at, 0.5); if (r !== 'arrived') return `plate: ${r}`; await D.advance(0.4); }
    if (gate?.only === other) { const was = D.alone; D.alone = false; const r = await D.friend(async (x) => { const r = await act(x); if (r === 'ok') return r; game.goToFriend(); await D.advance(0.3); return act(x); }, id); D.alone = was; await D.settled(200); return r; }
    if (gate?.hold) { const r = await D.hold(gate.hold.at); if (r !== 'ok') return `plate: ${r}`; } if (gate?.near) await D.beside(gate.near); await D.advance(0.4);
    const r = await use(id, answers); if (gate?.hold) await D.release(); await D.settled(0); return r;
  };

  /** Finishes a fight, with both playing in the same way. Points are spent as deeds, or the two would differ. */
  const settle = window.settle; window.settle = async (policy) => {
    D.policy = policy; void D.friend((p) => { D.policy = p; }, policy); if (g.state.mode === 'explore') while (g.stats.attributePoints) { const n = g.stats.attributePoints; g.manage('raise', n % 2 ? 'might' : 'vigour'); await D.settled(); if (g.stats.attributePoints === n) break; }
    const spend = Object.getOwnPropertyDescriptor(g.stats, 'attributePoints'); Object.defineProperty(g.stats, 'attributePoints', { configurable: true, get: () => 0 }); try { return await settle(policy); } finally { if (spend) Object.defineProperty(g.stats, 'attributePoints', spend); else delete g.stats.attributePoints; }
  };

  // --- For the runs of the one-player game (playthrough.mjs), which begin at its menu --------
  /** While something is being prepared on this page only, nothing goes out and the clock stands. `commit` hands it to both, as a saved game. */
  D.prepare = () => {
  if (D.desk) return; const desk = D.desk = { on: false, title: null, wanted: 1 }, out = wire.say.bind(wire), base = Object.getPrototypeOf(Object.getPrototypeOf(g)), wait = D.advance, WORDS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  wire.say = (m) => { if (!desk.on || m.t === 'save' || m.t === 'back' || m.t === 'difficulty' || m.t === 'peer' && m.m.k === 'test') out(m); };
  const prepare = (f) => (...a) => { desk.on = D.halt = true; return f(...a); };
  const begun = () => { desk.title?.remove(); desk.title = null; };
  g.startChapter = prepare((c, own) => { begun(); base.startChapter.call(g, c, own); }); g.startNew = prepare(() => { begun(); base.startNew.call(g); }); const begin = g.begin.bind(g); let loading = false; const tell = wire.onTell;
  wire.onTell = (m) => { loading = m.t === 'load'; if (loading) desk.on = D.halt = false; tell(m); loading = false; }; g.begin = (data, keep) => { if (!loading && !/\/assets\/|\/src\//.test(new Error().stack.split('\n')[2] ?? '')) desk.on = D.halt = true; begin(data, keep); };
  g.toMenu = prepare(() => { desk.title?.remove(); desk.title = document.createElement('div'); desk.title.className = 'menu on coop'; desk.title.style.display = 'none'; desk.title.innerText = 'Title'; const sub = document.createElement('p'); sub.className = 'sub'; desk.title.append(sub); document.body.append(desk.title); }); g.pause = () => {};
  desk.commit = async () => {
    desk.title?.remove(); desk.title = null; const { epoch } = pact, data = structuredClone(g.state.data), { x, y, z, yaw } = g.player; Object.assign(data.player, { x, y, z, yaw }); if (data.second) Object.assign(data.second, { x, y, z, yaw }); out({ t: 'save', epoch, data }); out({ t: 'back', on: true }); void D.friend(() => { wire.say({ t: 'back', on: true }); });
    for (let i = 0; i < 400 && (pact.epoch === epoch || !wire.playing); i++) await D.real(20); await D.real(60);
  };
  D.advance = async (seconds) => { if (desk.title) return D.real(0); if (desk.on) await desk.commit(); return wait(seconds); };
  // On this page alone a flag is simply set, with all that follows from it, as in the one-player game.
  { const set = g.state.set; g.state.set = (...x) => { if (!desk.on) return set(...x); const { performed, inFrame } = g; g.performed = true; g.inFrame = false; set(...x); g.performed = performed; g.inFrame = inFrame; }; }
  // What a run puts into the bag, or sets, with its own hands has to happen on the other page too. The game's own calls come from its files, and are left alone.
  for (const [owner, path, names] of [[g.inventory, 'inventory', ['add', 'remove', 'equip', 'unequip']], [g.stats, 'stats', ['spendPoint']], [g.state, 'state', ['set']]]) for (const name of names) {
    const own = owner[name]; owner[name] = function (...x) { if (!desk.on && !/\/assets\/|\/src\//.test(new Error().stack.split('\n')[2] ?? '')) void D.friend((where, what, y) => { game[where][what](...y); }, path, name, x); return own.apply(this, x); };
  }
  // The friend may set something off on the way. A person would hear it out, and then do what they were going to do.
  { const once = window.act; window.act = async (id, answers) => { for (let n = 0; ; n++) { const r = await once(id, answers); if (n > 1 && /prompt was/.test(r)) return `${r} (${JSON.stringify({ mode: g.state.mode, at: D.pos(), first: !!g.director.opening, deed: g.deed?.key, resting: g.resting, slot: g.slot, playing: wire.playing })})`; if (n > 1 || !/: (dialogue|combat|prompt was "")/.test(r)) return r; await window.pump?.(() => g.state.mode === 'explore', answers, 200); await D.settled(0); } }; }
  const click = window.click; window.chapter = async (word) => { desk.wanted = WORDS.indexOf(word) + 1; return 'ok'; };
  window.click = async (text) => {
    if (text === 'Start this puzzle again') { g.propose('again'); await D.settled(); return 'ok'; } if (text === 'Resume') return 'ok';
    if (!desk.title) { await D.friend((t) => { D.page = t; }, text); const r = await click(text); for (let i = 0; i < 100 && document.querySelector('.menu.on:not(.coop)'); i++) await D.real(20); return r; }
    if (text === 'Continue campaign') { const last = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((c) => g.saves.load(c)).filter(Boolean).sort((x, y) => y.savedAt - x.savedAt)[0]; begin(last); await desk.commit(); return 'ok'; }
    if (text === 'Start new campaign') { desk.wanted = 1; desk.own = false; } if (text === 'Bring my own Kael') desk.own = true; if (text === 'Start with a ready-made Kael') desk.own = false;
    if (['Story', 'Normal', 'Hard'].includes(text)) { out({ t: 'difficulty', difficulty: text.toLowerCase() }); if (desk.wanted === 1) g.startNew(); else g.startChapter(desk.wanted, !!desk.own); await desk.commit(); } return 'ok';
  };
  };

  // --- Playing along ----------------------------------------------------------------
  D.playAlong = async () => {
    const seen = new WeakMap(), wait = (b, ms) => { const t = performance.now(); if (!seen.has(b)) seen.set(b, t); return t - seen.get(b) < ms; }; let far = 0;
    for (;;) {
      await D.real(20); if (D.alone || !wire.playing) continue; const paper = document.querySelector('.paper-wrap.on button'); if (paper) { if (!wait(paper, 140)) paper.click(); continue; }
      const page = [...document.querySelectorAll('.menu.on:not(.coop) button')]; if (page.length) { const said = page.find((b) => D.page && b.innerText.includes(D.page)); if (!wait(page[0], said ? 60 : 3000)) (said ?? page[0]).click(); continue; }
      if (document.querySelector('.dialogue.on .name-box')) continue; // The first page gives the name.
      const talk = [...document.querySelectorAll('.dialogue.on .choices button')]; if (talk.length) { if (wait(talk[0], 140)) continue; if (talk.length === 1) { if (!wait(talk[0], 200)) { talk[0].click(); seen.set(talk[0], performance.now() + 1500); } } else { const b = talk.find((x) => x.classList.contains('theirs') && !x.classList.contains('mine')); b?.click(); } continue; }
      if (g.state.mode === 'combat') { D.chooseIn(); continue; }
      if (g.state.mode === 'explore' && !D.busy && !D.held && g.slot === 1 && !g.deed && !g.together(9)) { if (++far > 12) { far = 0; g.goToFriend(); } } else far = 0;
    }
  };
})();
