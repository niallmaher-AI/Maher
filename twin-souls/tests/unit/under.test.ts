import { describe, expect, it } from 'vitest';
import { BOSS, guardRule } from '../../src/combat/BossRules';
import { CombatManager } from '../../src/combat/CombatManager';
import { ALLIES, allyWith } from '../../src/data/allies';
import { DIALOGUE } from '../../src/data/dialogue';
import { ITEMS } from '../../src/data/items';
import { HOPES } from '../../src/data/legacy';
import { UNDER_DECISIONS, UNDER_FINDS, UNDER_HINTS, UNDER_INTERACTIONS, UNDER_PATROLS, UNDER_QUEST, UNDER_TRIGGERS } from '../../src/data/under';
import { UNDER_DIALOGUE, UNDER_PARLEY } from '../../src/data/underTalk';
import { VISIT_DIALOGUE, VISIT_PARLEY, VISITS } from '../../src/data/visits';
import { canCarryOver, carryOver, readyMade } from '../../src/game/Chapters';
import { GameState, newGame } from '../../src/game/GameState';
import { parseBackup, parseSave } from '../../src/game/SaveManager';
import { placeOf, travelTo } from '../../src/game/Travel';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { hopes, leaning } from '../../src/story/Legacy';
import { allLit, LAMPS_START, layToy, readLamps, readToys, tapsToTurn, TOYS, toysHome, turnTap, writeLamps } from '../../src/story/UnderPuzzles';
import { keepUnder, onFloor, OPEN, underHeight, UX, walls } from '../../src/world/UnderShape';

const TALK = { ...UNDER_DIALOGUE, ...UNDER_PARLEY, ...VISIT_DIALOGUE, ...VISIT_PARLEY };
const effects = () => [...UNDER_INTERACTIONS, ...UNDER_TRIGGERS].flatMap((i) => i.do ?? []).concat(Object.values(TALK).flatMap((t) => Object.values(t.nodes)).flatMap((n) => [...(n.do ?? []), ...(n.choices ?? []).flatMap((c) => c.do ?? [])]));
const finished = () => { const d = readyMade(3); d.stats.level = 11; d.gold = 64; Object.assign(d.flags, { chapter_three_complete: true, cat_with: true, cat_name: 'Mr Tibbs', ch3_bell: 'silent' }); return d; };

describe('the puzzles of the older city', () => {
  it('the lamps can be lit from every state, by following the last hint', () => {
    for (let n = 0; n < 32; n++) { let lit = [0, 1, 2, 3, 4].map((i) => !!(n >> i & 1)); const taps = tapsToTurn(lit); if (n !== 31) expect(taps.length).toBeGreaterThan(0); for (const t of taps) lit = turnTap(lit, t); expect(allLit(lit)).toBe(true); }
    expect(allLit(LAMPS_START)).toBe(false);
  });
  it('the four things have one right place each, and damaged saves start again', () => {
    let at = readToys(undefined); expect(toysHome(at)).toBe(false); TOYS.forEach((t, i) => { at = layToy(at, i, t.whose); }); expect(toysHome(at)).toBe(true); expect(readToys(at.join())).toEqual(at);
    expect(toysHome(layToy(at, 0, 'sun'))).toBe(false); expect(readToys('sun,cellar')).toEqual(readToys('')); expect(readLamps('11x')).toEqual(LAMPS_START); expect(readLamps(writeLamps([true, true, false, true, false]))).toEqual([true, true, false, true, false]);
  });
  it('each has a small hint and a plainer one', () => { for (const h of Object.values(UNDER_HINTS)) { expect(h.small).toBeTruthy(); expect(h.plain).not.toBe(h.small); } });
});

describe('Chapter Four story data', () => {
  it('uses real items and conversations', () => {
    for (const e of effects()) if ('give' in e) expect(ITEMS[e.give], e.give).toBeDefined();
    for (const i of UNDER_INTERACTIONS) { if (i.talk) expect(DIALOGUE[i.talk], i.talk).toBeDefined(); if (i.read?.body.startsWith('@')) expect(ITEMS[i.read.body.slice(1)].body).toBeTruthy(); }
    for (const v of Object.values(VISITS)) for (const p of v!.people) if (p.name) expect(DIALOGUE[p.talk], p.talk).toBeDefined();
    for (const a of ALLIES) expect(DIALOGUE[a.talk]).toBeDefined(); expect(new Set(UNDER_QUEST.map((q) => q.done)).size).toBe(UNDER_QUEST.length);
  });
  it('every conversation leads only to parts that exist', () => {
    for (const [id, t] of Object.entries(TALK)) for (const to of [...t.start.map((s) => s.node), ...Object.values(t.nodes).flatMap((n) => [n.to, ...(n.choices ?? []).map((c) => c.to)])]) if (to) expect(t.nodes[to], `${id}.${to}`).toBeDefined();
  });
  it('the list at the end names decisions and finds that exist', () => {
    const made = new Set(effects().flatMap((e) => ('decision' in e ? [e.decision] : []))); for (const d of UNDER_DECISIONS) expect(made.has(d), d).toBe(true);
    for (const f of UNDER_FINDS) expect(UNDER_INTERACTIONS.some((i) => `used_${i.id}` === f && i.secret), f).toBe(true);
  });
  it('a door that opens never leaves two things to do in the same place', () => { const shut = UNDER_INTERACTIONS.find((i) => i.id === 'gate_shut')!, open = UNDER_INTERACTIONS.find((i) => i.id === 'gate_open')!; expect(shut.if).toEqual([{ notFlag: 'u_choice' }]); expect(open.if).toContainEqual({ flag: 'u_choice' }); });
  it('the cat is never the only way', () => { const path = new Set(UNDER_QUEST.map((q) => q.done)); for (const i of [...UNDER_INTERACTIONS, ...UNDER_TRIGGERS]) if (i.do?.some((e) => 'set' in e && path.has(e.set))) expect(JSON.stringify(i.if ?? []), i.id).not.toMatch(/cat_with|cat_fate/); });
});

describe('the plan of the older city', () => {
  it('puts everything to be found, and everybody who walks, on open floor at the right height', () => {
    for (const i of UNDER_INTERACTIONS) { expect(onFloor(i.at[0], i.at[2]), i.id).toBe(true); expect(Math.abs(underHeight(i.at[2]) - i.at[1]), i.id).toBeLessThan(0.1); }
    for (const p of UNDER_PATROLS) for (const [x, z] of [...p.route, ...(p.ambush?.hide ?? [])]) expect(onFloor(x, z, 0.8), p.id).toBe(true);
  });
  it('is one place: every part can be reached from the stair', () => {
    const seen = new Set([OPEN[0].id]), todo = [OPEN[0]]; while (todo.length) { const p = todo.pop()!; for (const q of OPEN) if (!seen.has(q.id) && q.minX <= p.maxX && q.maxX >= p.minX && q.minZ <= p.maxZ && q.maxZ >= p.minZ) { seen.add(q.id); todo.push(q); } } expect(seen.size).toBe(OPEN.length);
  });
  it('has walls all round, and brings back anybody who gets through one', () => { expect(walls().length).toBeGreaterThan(40); expect(keepUnder(UX, 30)).toBeNull(); const back = keepUnder(UX + 60, 30)!; expect(onFloor(back.x, back.z)).toBe(true); });
});

describe('beginning Chapter Four', () => {
  it('brings everything down the stair, and leaves the old save as it was', () => { const old = finished(), before = JSON.stringify(old), d = carryOver(old); expect([d.chapter, d.stats.level, d.gold, d.flags.cat_name, d.flags.ch3_bell]).toEqual([4, 11, 64, 'Mr Tibbs', 'silent']); expect(d.player.x).toBe(UX); expect(JSON.stringify(old)).toBe(before); });
  it('needs a finished Chapter Three, or offers a ready-made Kael', () => { expect(canCarryOver(readyMade(3))).toBe(false); expect(canCarryOver(finished())).toBe(true); const d = readyMade(4); expect(d.chapter).toBe(4); expect(parseSave(JSON.stringify(d))?.chapter).toBe(4); });
  it('a backup file can hold all four chapters', () => { const all = [newGame(), readyMade(2), readyMade(3), readyMade(4)]; expect(parseBackup(JSON.stringify({ game: 'the-twin-souls', saves: all }))?.map((s) => s.chapter)).toEqual([1, 2, 3, 4]); });
});

describe('travelling back', () => {
  const below = () => { const d = readyMade(4); d.flags.ready_made = false; d.flags.u_opened = true; d.discovered = ['u_street']; return d; };
  it('changes the place and not the story, and remembers each place', () => {
    const d = below(), up = travelTo(d, 1); expect([up.chapter, placeOf(up), up.gold]).toEqual([4, 1, d.gold]); expect(up.discovered).toEqual([]); up.discovered = ['forge'];
    const on = travelTo(up, 3); expect(placeOf(on)).toBe(3); const back = travelTo(on, 4); expect([placeOf(back), back.visiting, back.discovered]).toEqual([4, undefined, ['u_street']]); expect(travelTo(back, 1).discovered).toEqual(['forge']);
  });
  it('finds a place as an earlier save left it, but not for a ready-made Kael', () => { const one = newGame(); one.discovered = ['well']; expect(travelTo(below(), 1, one).discovered).toEqual(['well']); expect(travelTo(readyMade(4), 1, one).discovered).toEqual([]); });
  it('is kept in the save, and a save from before there was travelling still opens', () => { const up = travelTo(below(), 2); expect(placeOf(parseSave(JSON.stringify(up))!)).toBe(2); const old = JSON.parse(JSON.stringify(finished())); delete old.places; delete old.visiting; expect(placeOf(parseSave(JSON.stringify(old))!)).toBe(3); });
  it('every place says something else after the graves have stirred', () => { for (const v of Object.values(VISITS)) { expect(v!.before).not.toBe(v!.after); expect(v!.people.length).toBeGreaterThan(1); } for (const [id, t] of Object.entries(VISIT_DIALOGUE)) if (!/idony/.test(id)) expect(t.start.length > 1 || JSON.stringify(t).includes('chapter_four_complete') || Object.values(VISITS).some((v) => v!.people.some((p) => p.talk === id && p.if)), id).toBe(true); });
});

describe('two people with new names', () => {
  it('the smith is Garrick everywhere, and his hauberk is still the same thing in an old save', () => { expect(ITEMS.hauberk.name).toMatch(/Garrick/); const d = newGame(); d.inventory = { hauberk: 1 }; const s = new GameState(); s.data = parseSave(JSON.stringify(d))!; expect(new Inventory(s).has('hauberk')).toBe(true); });
  it('no conversation calls the smith Oswin any more', () => { for (const [id, t] of Object.entries(DIALOGUE)) for (const n of Object.values(t.nodes)) if (/Oswin/.test(n.text)) expect(n.text, id).toMatch(/Thrale|General/); });
});

describe('what the choices decide later', () => {
  it('old saves count, and every hope that was missed says what would have changed it', () => {
    const d = readyMade(4); Object.assign(d.flags, { corin_saved: true, m_choice: 'refuse', idony_told: 'forgiven', u_choice: 'told', nan_settled: true, guard_fate: 'relieved', watch_called: true }); expect(hopes(d).filter((h) => !h.met)).toEqual([]);
    d.flags.u_choice = 'kept'; d.flags.boy_below = true; expect(hopes(d).filter((h) => !h.met).map((h) => h.id)).toEqual(['boy', 'truth']); for (const h of HOPES) expect(h.missed.length).toBeGreaterThan(20);
    expect(hopes(newGame()).every((h) => h.chapter === 1)).toBe(true);
  });
  it('which sword he has listened to', () => { const d = readyMade(4); Object.assign(d.flags, { ch3_bell: 'rung', u_choice: 'told', guard_fate: 'relieved' }); expect(leaning(d)).toEqual({ solara: 2, umbra: 1 }); });
});

describe('fighting with an ally', () => {
  const fight = (ids: string[], health?: number) => {
    const state = new GameState(); state.data = readyMade(4); const inventory = new Inventory(state), stats = new PlayerStats(state, inventory); stats.restore(); if (health) stats.damage(stats.health - health);
    return new CombatManager(ids, { stats, energy: new SpiritEnergy(state, inventory), inventory, souls: new TwinSouls(state) }, guardRule(), () => 0.5, allyWith({ with_idony: true }), () => 'story');
  };
  it('one at a time, and only while the flag is set', () => { expect(allyWith({})).toBeUndefined(); expect(allyWith({ with_idony: true })?.name).toBe('Dame Idony'); });
  it('the ally acts by herself after Kael, and nobody can hurt her', () => { const c = fight(['counted', 'counted']), before = c.enemies.reduce((n, e) => n + e.health, 0); const events = c.act('defend', 0); expect(events.some((e) => e.t === 'ally')).toBe(true); expect(c.enemies.reduce((n, e) => n + e.health, 0)).toBeLessThan(before); });
  it('she binds his wounds when he is badly hurt, and not every round', () => { const c = fight(['counted'], 40); const tended = () => c.act('defend', 0).filter((e) => e.t === 'ally' && e.anim === 'tend').length; expect(tended() + tended()).toBe(1); });
  it('the King\'s guard cover one another, and the swords help more once they know', () => { expect(BOSS.known).toBeGreaterThan(1); const c = fight(['guard_crewe', 'guard_stane', 'guard_holt']); expect(c.enemies).toHaveLength(3); expect(c.rule.status!(c)).toBeTruthy(); });
});
