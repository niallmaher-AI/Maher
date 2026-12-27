import { describe, expect, it } from 'vitest';
import { heraldRule, wardensRule } from '../../src/combat/BossRules';
import { CombatManager } from '../../src/combat/CombatManager';
import { buildAreaAt } from '../../src/data/buildAreas';
import { GATHERING } from '../../src/data/buildables';
import { ALL_CHAPTERS, CHAPTERS } from '../../src/data/chapters';
import { CITY_DECISIONS, CITY_FINDS, CITY_HINTS, CITY_INTERACTIONS, CITY_PATROLS, CITY_PILES, CITY_QUEST, CITY_TRIGGERS } from '../../src/data/city';
import { CITY_DIALOGUE, CITY_PARLEY } from '../../src/data/cityTalk';
import { DIALOGUE } from '../../src/data/dialogue';
import { ITEMS } from '../../src/data/items';
import { canCarryOver, carryOver, readyMade } from '../../src/game/Chapters';
import { controls } from '../../src/game/Controls';
import { GameState, newGame } from '../../src/game/GameState';
import { parseBackup, parseSave } from '../../src/game/SaveManager';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { tidyName } from '../../src/story/CityLife';
import { bargeFloat, KINGS_ANSWER, KINGS_START, kingsSolved, locksSolved, LOCKS_START, nextWheel, pull, readKings, readMarks, RINGING, turnKing, turnWheel, type Marks } from '../../src/story/CityPuzzles';
import { CANAL, cityHeight, CX, keepInCity, ROWS, rowBase, within } from '../../src/world/CityShape';

const effects = () => [...CITY_INTERACTIONS, ...CITY_TRIGGERS].flatMap((i) => i.do ?? []).concat(Object.values({ ...CITY_DIALOGUE, ...CITY_PARLEY }).flatMap((t) => Object.values(t.nodes)).flatMap((n) => [...(n.do ?? []), ...(n.choices ?? []).flatMap((c) => c.do ?? [])]));

describe('the puzzles of Ostrey', () => {
  it('the locks can be solved from every state the player can reach, by following the last hint', () => {
    const seen = new Map<string, Marks>([[LOCKS_START.join(), LOCKS_START]]), queue = [LOCKS_START];
    while (queue.length) { const m = queue.shift()!; for (const w of [0, 1, 2]) { const n = turnWheel(m, w); if (n && !seen.has(n.join())) { seen.set(n.join(), n); queue.push(n); } } }
    expect(seen.size).toBeGreaterThan(5);
    for (const start of seen.values()) { let m = start, turns = 0; while (!locksSolved(m) && turns++ < 20) m = turnWheel(m, nextWheel(m))!; expect(locksSolved(m), start.join()).toBe(true); expect(turns).toBeLessThan(12); }
  });
  it('are not solved to begin with, and water is never made or lost', () => { expect(locksSolved(LOCKS_START)).toBe(false); let m = LOCKS_START; for (let i = 0; i < 30; i++) m = turnWheel(m, i % 3) ?? m; expect(m.reduce((a, b) => a + b)).toBe(LOCKS_START.reduce((a, b) => a + b)); });
  it('the chain holds the barge down until the lower pound is dry', () => { expect(bargeFloat([0, 3, 1])).toBe(1); expect(bargeFloat([1, 2, 0])).toBe(2); });
  it('the ropes start again after a wrong one', () => {
    let rung: number[] = []; for (const r of RINGING) rung = pull(rung, r).rung; expect(rung.length).toBe(4);
    expect(pull([RINGING[0], RINGING[1]], RINGING[0])).toEqual({ rung: [], right: false, done: false }); expect(pull(RINGING.slice(0, 3), RINGING[3]).done).toBe(true);
  });
  it('the kings have one answer, and none of them stands right by chance', () => { expect(KINGS_START.some((k, i) => k === KINGS_ANSWER[i])).toBe(false); let k = KINGS_START; for (let i = 0; i < 4; i++) while (k[i] !== KINGS_ANSWER[i]) k = turnKing(k, i); expect(kingsSolved(k)).toBe(true); });
  it('damaged saves of a puzzle start it again', () => { expect(readMarks('9,9')).toEqual(LOCKS_START); expect(readKings('1,2,x,4')).toEqual(KINGS_START); });
  it('each has a small hint and a plainer one', () => { for (const h of Object.values(CITY_HINTS)) { expect(h.small).toBeTruthy(); expect(h.plain).not.toBe(h.small); } });
});

describe('Chapter Three story data', () => {
  it('uses real items and conversations, and names nothing twice in any chapter', () => {
    for (const e of effects()) if ('give' in e) expect(ITEMS[e.give], e.give).toBeDefined();
    for (const i of CITY_INTERACTIONS) { if (i.talk) expect(DIALOGUE[i.talk], i.talk).toBeDefined(); if (i.read?.body.startsWith('@')) expect(ITEMS[i.read.body.slice(1)].body).toBeTruthy(); }
    const ids = ALL_CHAPTERS.flatMap((c) => [...CHAPTERS[c].interactions, ...CHAPTERS[c].triggers, ...CHAPTERS[c].patrols]).map((i) => i.id); expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(CITY_QUEST.map((q) => q.done)).size).toBe(CITY_QUEST.length);
  });
  it('every conversation leads only to parts that exist', () => {
    for (const [id, t] of Object.entries({ ...CITY_DIALOGUE, ...CITY_PARLEY })) for (const to of [...t.start.map((s) => s.node), ...Object.values(t.nodes).flatMap((n) => [n.to, ...(n.choices ?? []).map((c) => c.to)])]) if (to) expect(t.nodes[to], `${id}.${to}`).toBeDefined();
  });
  it('the list at the end names decisions and finds that exist', () => {
    const made = new Set(effects().flatMap((e) => ('decision' in e ? [e.decision] : []))); for (const d of CITY_DECISIONS) expect(made.has(d), d).toBe(true);
    for (const f of CITY_FINDS) expect(CITY_INTERACTIONS.some((i) => `used_${i.id}` === f && i.secret), f).toBe(true);
  });
  it('the cat is never the only way: nothing on the main path asks for it', () => { const path = new Set(CITY_QUEST.map((q) => q.done)); for (const i of [...CITY_INTERACTIONS, ...CITY_TRIGGERS]) if (i.do?.some((e) => 'set' in e && path.has(e.set))) expect(JSON.stringify(i.if ?? []), i.id).not.toMatch(/cat_with|cat_fate|grating/); });
  it('puts everything to be found where Kael can stand', () => {
    for (const i of CITY_INTERACTIONS.filter((x) => x.at[1] < 1 && x.at[2] < 66)) { expect(keepInCity(i.at[0], i.at[2]), i.id).toBeNull(); expect(cityHeight(i.at[0], i.at[2]), i.id).toBeCloseTo(0, 1); for (const r of ROWS) { const b = rowBase(r), away = Math.min(Math.abs(i.at[0] - b.minX), Math.abs(i.at[0] - b.maxX), Math.abs(i.at[2] - b.minZ), Math.abs(i.at[2] - b.maxZ)); expect(within(b, i.at[0], i.at[2]) && away > 1, `${i.id} in ${r.id}`).toBe(false); } }
  });
  it('leaves more timber and stone than the lodging needs, and lets nobody build over the canal', () => {
    const near = CITY_PILES.filter((p) => p.z < CANAL.south); expect(near.filter((p) => p.material === 'timber').length * GATHERING.timberPile.timber).toBeGreaterThanOrEqual(20); expect(near.filter((p) => p.material === 'stone').length * 5).toBeGreaterThanOrEqual(10);
    for (let x = CX - 46; x <= CX + 46; x += 2) for (let z = CANAL.south - 6; z <= 66; z += 2) expect(buildAreaAt(x, z, 0)).toBeUndefined(); expect(buildAreaAt(CX - 30, -46, 0)?.id).toBe('ostrey');
  });
});

describe('beginning Chapter Three', () => {
  const finished = () => { const d = readyMade(2); d.stats.level = 9; d.gold = 91; Object.assign(d.flags, { chapter_two_complete: true, m_choice: 'accept' }); return d; };
  it('brings level, gold and the choice on the mountain, and leaves the old save as it was', () => { const old = finished(), before = JSON.stringify(old), d = carryOver(old); expect([d.chapter, d.stats.level, d.gold, d.flags.m_choice, d.player.x]).toEqual([3, 9, 91, 'accept', CX]); expect(JSON.stringify(old)).toBe(before); });
  it('needs a finished Chapter Two', () => { expect(canCarryOver(readyMade(2))).toBe(false); expect(canCarryOver(finished())).toBe(true); const one = newGame(); one.flags.chapter_complete = true; expect(carryOver(one).chapter).toBe(2); });
  it('offers a ready-made Kael, who refused the army', () => { const d = readyMade(3); expect([d.chapter, d.stats.level, d.skills.length, d.flags.m_choice]).toEqual([3, 8, 4, 'refuse']); expect(parseSave(JSON.stringify(d))?.chapter).toBe(3); expect(canCarryOver(d)).toBe(false); });
  it('a backup file can hold all three chapters', () => { const all = [newGame(), readyMade(2), readyMade(3)]; expect(parseBackup(JSON.stringify({ game: 'the-twin-souls', saves: all }))?.map((s) => s.chapter) ?? 'refused').toEqual([1, 2, 3]); });
});

describe('the name of the cat', () => {
  it('keeps what people type, without the signs that would break a sentence', () => { expect(tidyName('  Mr   Tibbs ')).toBe('Mr Tibbs'); expect(tidyName('{cat}<b>')).toBe('cat b'); expect(tidyName('   ')).toBe(''); expect(tidyName('Áine Ó Néill')).toBe('Áine Ó Néill'); expect(tidyName('x'.repeat(60)).length).toBe(20); });
  it('stands in for {cat}', () => { controls.words.cat = 'Mr Tibbs'; expect(controls.fill('"{cat}, come here."')).toBe('"Mr Tibbs, come here."'); controls.words.cat = 'the cat'; });
});

describe('the great fights of Ostrey', () => {
  const fight = (ids: string[], rule: ConstructorParameters<typeof CombatManager>[2]) => { const state = new GameState(); state.data = readyMade(3); const inventory = new Inventory(state), stats = new PlayerStats(state, inventory); stats.restore(); return new CombatManager(ids, { stats, energy: new SpiritEnergy(state, inventory), inventory, souls: new TwinSouls(state) }, rule, () => 0.5, undefined, () => 'story'); };
  it('a warden that falls alone is rung up again', () => { const c = fight(['bell_warden', 'bell_warden'], wardensRule()); c.enemies[0].health = 0; c.act('defend', 1); expect(c.enemies[0].health).toBe(0); c.act('defend', 1); expect(c.enemies[0].health).toBeGreaterThan(0); });
  it('two that fall together stay down', () => { const c = fight(['bell_warden', 'bell_warden'], wardensRule()); c.enemies[0].health = 0; c.enemies[1].health = 1; c.act('attack', 1); expect(c.outcome).toBe('victory'); });
  it('the Herald takes the strength from the sword that he calls, one after the other', () => { const c = fight(['herald'], heraldRule()), hit = (kind: string) => c.rule.modifyDamage!(c, 0, 100, kind); expect(hit('shadow')).toBeLessThan(hit('steel')); expect(hit('light')).toBeGreaterThan(hit('steel')); c.act('defend', 0); expect(hit('light')).toBeLessThan(hit('steel')); expect(hit('shadow')).toBeGreaterThan(hit('steel')); });
  it('are the only fights that cannot be avoided, apart from one ambush', () => { expect(CITY_PATROLS.filter((p) => p.ambush).map((p) => p.id)).toEqual(['c_rope']); });
});
