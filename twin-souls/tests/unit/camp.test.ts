import { describe, expect, it } from 'vitest';
import type { PieceId } from '../../src/data/buildables';
import { BOSS, marshalRule, waveRule } from '../../src/combat/BossRules';
import { CombatManager } from '../../src/combat/CombatManager';
import type { EncounterRule } from '../../src/combat/EncounterRules';
import { onGrid, type Placed } from '../../src/building/BuildPlan';
import { buildAreaAt } from '../../src/data/buildAreas';
import { CAMP_DECISIONS, CAMP_FINDS, CAMP_INTERACTIONS, CAMP_PATROLS, CAMP_PILES, CAMP_QUEST, CAMP_STORIES, CAMP_TRIGGERS, CAMPERS, FOES, FOLK, postAt } from '../../src/data/camp';
import { CAMP_DIALOGUE, CAMP_PARLEY } from '../../src/data/campTalk';
import { DIALOGUE } from '../../src/data/dialogue';
import { ENEMIES } from '../../src/data/enemies';
import { ITEMS } from '../../src/data/items';
import { canCarryOver, carryOver, readyMade } from '../../src/game/Chapters';
import { GameState } from '../../src/game/GameState';
import { parseSave } from '../../src/game/SaveManager';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { allSettled, HELPER_IDS, holds, load, playNight, readPitches, SETTLED, strips, verdict, wallsWorth, WISHES, type Night, type Situation } from '../../src/story/CampDefence';
import { CAMP, campHeight, GAPS, keepInCamp, KX, LINES, PITCHES, STONE, WALL_Z, type GapId } from '../../src/world/CampShape';

const TALK = { ...CAMP_DIALOGUE, ...CAMP_PARLEY };
const effects = () => [...CAMP_INTERACTIONS, ...CAMP_TRIGGERS].flatMap((i) => i.do ?? []).concat(Object.values(TALK).flatMap((t) => Object.values(t.nodes)).flatMap((n) => [...(n.do ?? []), ...(n.choices ?? []).flatMap((c) => c.do ?? [])]));
const piece = (kind: PieceId, x: number, z = WALL_Z, turn = 0): Placed => ({ kind, x, z, level: 0, turn, base: 0 });
/** One kind of piece right across a gap. */
const row = (gap: GapId, kind: PieceId, z = WALL_Z): Placed[] => { const g = GAPS.find((q) => q.id === gap)!; return [-3, -1, 1, 3].map((d) => piece(kind, g.x + d, z)); };
const at = (over: Partial<Situation> = {}): Situation => ({ night: 1, pieces: [], posted: {}, settled: false, dead: null, difficulty: 'normal', ...over });

const battle = (ids: string[], rule: EncounterRule) => {
  const state = new GameState(); state.data = readyMade(5); const inventory = new Inventory(state), stats = new PlayerStats(state, inventory); stats.restore();
  return new CombatManager(ids, { stats, energy: new SpiritEnergy(state, inventory), inventory, souls: new TwinSouls(state) }, rule, () => 0.5, undefined, () => 'normal');
};

describe('defending the camp', () => {
  it('every square of every gap is a place where a piece fits', () => { for (const g of GAPS) for (const z of LINES) for (const p of row(g.id, 'wall', z)) { expect(onGrid(p), `${p.x},${p.z}`).toBe(true); expect(buildAreaAt(p.x, p.z, 0)?.id).toBe('long_camp'); } });
  it('counts only what closes the gap: along the wall, on the ground, the two best in each square', () => {
    expect(wallsWorth(row('road', 'wall'), 'road')).toBe(8); expect(wallsWorth(row('road', 'wall'), 'west')).toBe(0); expect(wallsWorth([piece('wall', KX + 1, WALL_Z, 1)], 'road')).toBe(0); expect(wallsWorth([{ ...piece('wall', KX + 1), level: 1 }], 'road')).toBe(0);
    const three = LINES.flatMap((z) => row('road', 'fence', z)); expect(strips(three, 'road')).toEqual([2, 2, 2, 2]); expect(wallsWorth([...three, ...row('road', 'stone_wall')], 'road')).toBe(16);
  });
  it('an open square halves the rest', () => { expect(wallsWorth(row('road', 'stone_wall').slice(1), 'road')).toBe(4); expect(verdict(at({ pieces: row('road', 'stone_wall').slice(1) }), 'road')).toContain('One stretch of it is still open'); });
  it('people, a fire and a night\'s sleep all help', () => {
    const s = at({ posted: { corin: 'road', hesper: 'road' } }); expect(holds(s, 'road')).toBe(7); expect(holds({ ...s, settled: true }, 'road')).toBe(9); expect(holds({ ...s, pieces: [piece('campfire', KX + 1, WALL_Z + 1)] }, 'road')).toBe(9);
    expect(holds(at({ night: 3, dead: 'in' }), 'east')).toBeGreaterThan(holds(at({ night: 3, dead: 'out' }), 'east')); expect(load(at({ night: 3, dead: 'out' }), 'road')).toBeLessThan(load(at({ night: 3, dead: 'in' }), 'road')); expect(load(at({ difficulty: 'story' }), 'road')).toBeLessThan(load(at(), 'road'));
  });
  it('Kael always fights where he stands, and again wherever they get through', () => {
    const none = playNight(at({ night: 2 }), 'road'); expect(none.fights.map((f) => f.gap)).toEqual(['road', 'west', 'east']); expect(none.broken).toEqual(['west', 'east']);
    const all = GAPS.flatMap((g) => [...row(g.id, 'stone_wall'), ...row(g.id, 'barricade', WALL_Z - 2)]), good = playNight(at({ night: 2, pieces: all }), 'road'); expect(good.fights).toHaveLength(1); expect(good.broken).toEqual([]); expect(good.fights[0].foes).toBe(1); expect(good.fights[0].tired).toBeCloseTo(0.24);
  });
  it('what breaks is what was built there, the outermost first, and is never more than there is', () => {
    const pieces = [...row('road', 'barricade', WALL_Z - 2), ...row('road', 'stone_wall')], out = playNight(at({ night: 3, dead: 'in', pieces }), 'road'); expect(out.lost.length).toBeGreaterThan(0); for (const p of out.lost) expect(p.kind).toBe('barricade');
    for (const night of [1, 2, 3] as Night[]) for (const g of GAPS) { const o = playNight(at({ night, pieces }), g.id); expect(new Set(o.lost).size).toBe(o.lost.length); for (const p of o.lost) expect(pieces).toContain(p); for (const f of o.fights) expect(FOES[night][f.foes - 1]).toBeDefined(); }
  });
  it('all three nights can be held everywhere with what lies about the camp, whatever was chosen', () => {
    // Every heap is five pieces of timber or stone, and is filled again each morning. Pieces that stand are kept.
    const timber = CAMP_PILES.filter((p) => p.material === 'timber').length * 5, stone = CAMP_PILES.filter((p) => p.material === 'stone').length * 5;
    const full = GAPS.flatMap((g) => [...row(g.id, 'wall'), ...row(g.id, 'barricade', WALL_Z - 2)]), posted = { idony: 'road', brannoc: 'west', hesper: 'east' } as const; expect(24 * 2).toBeLessThan(timber * 2); expect(stone).toBeGreaterThan(20);
    for (const dead of ['in', 'out'] as const) for (const night of [1, 2, 3] as Night[]) expect(playNight(at({ night, dead, settled: night > 1, pieces: full, posted }), 'road').broken, `${night} ${dead}`).toEqual([]);
  });
  it('those who climb the barricades are tired, but never beaten by it', () => {
    const fight = (tired: number) => battle(['risen_levy'], waveRule(tired));
    const fresh = fight(0).enemies[0], tired = fight(0.3).enemies[0]; expect(fresh.health).toBe(ENEMIES.risen_levy.health); expect(tired.health).toBeLessThan(fresh.health); expect(tired.health).toBeGreaterThan(fresh.health * 0.6);
  });
});

describe('the five households', () => {
  it('have one way to be settled, which every wish agrees with', () => { expect(allSettled(SETTLED)).toBe(true); for (const w of WISHES) expect(w.ok(SETTLED), w.says).toBe(true); expect(SETTLED).toHaveLength(5); expect(PITCHES).toHaveLength(5); });
  it('damaged saves start again', () => { expect(readPitches(undefined)).toEqual([-1, -1, -1, -1, -1]); expect(readPitches('9,x,2')).toEqual([-1, -1, 2, -1, -1]); expect(readPitches(SETTLED.join())).toEqual(SETTLED); });
});

describe('the Marshal and the fire', () => {
  const start = (hands: number) => battle(['marshal'], marshalRule(hands));
  it('grows by itself, more slowly with help, and can be beaten down', () => {
    const alone = start(0), helped = start(3), from = BOSS.fire.start; alone.act('defend', 0); helped.act('defend', 0); expect(alone.rule.meter!.value).toBeGreaterThan(from); expect(helped.rule.meter!.value).toBeLessThan(alone.rule.meter!.value);
    const before = alone.rule.meter!.value; alone.act('beat', 0); expect(alone.rule.meter!.value).toBeLessThan(before);
  });
});

describe('Chapter Five story data', () => {
  it('uses real items, enemies and conversations', () => {
    for (const e of effects()) if ('give' in e) expect(ITEMS[e.give], e.give).toBeDefined();
    for (const i of CAMP_INTERACTIONS) { if (i.talk) expect(DIALOGUE[i.talk], i.talk).toBeDefined(); if (i.read?.body.startsWith('@')) expect(ITEMS[i.read.body.slice(1)].body).toBeTruthy(); }
    for (const c of CAMPERS) expect(DIALOGUE[c.talk], c.talk).toBeDefined(); for (const p of CAMP_PATROLS) for (const m of p.members) expect(ENEMIES[m], m).toBeDefined(); for (const list of Object.values(FOES).flat()) for (const m of list) expect(ENEMIES[m], m).toBeDefined();
    expect(new Set(CAMP_QUEST.map((q) => q.done)).size).toBe(CAMP_QUEST.length);
  });
  it('every conversation leads only to parts that exist', () => { for (const [id, t] of Object.entries(TALK)) for (const to of [...t.start.map((s) => s.node), ...Object.values(t.nodes).flatMap((n) => [n.to, ...(n.choices ?? []).map((c) => c.to)])]) if (to) expect(t.nodes[to], `${id}.${to}`).toBeDefined(); });
  it('the list at the end names decisions and finds that exist', () => {
    const made = new Set([...effects().flatMap((e) => ('decision' in e ? [e.decision] : [])), 'nights', 'orchard']); for (const d of CAMP_DECISIONS) expect(made.has(d), d).toBe(true);
    for (const f of CAMP_FINDS) expect(CAMP_INTERACTIONS.some((i) => `used_${i.id}` === f && i.secret), f).toBe(true);
  });
  it('both patrols can be talked to, and a side story ends however they are dealt with', () => { for (const p of CAMP_PATROLS) expect(CAMP_PARLEY[`parley_${p.id}`], p.id).toBeDefined(); const s = CAMP_STORIES.find((q) => q.done === 'c_riders_gone')!; expect(s).toBeDefined(); expect(CAMP_PATROLS.some((p) => p.beaten === s.done)).toBe(true); });
  it('the great bell of Ostrey decides who is here, and never both', () => {
    const here = (bell: string) => CAMPERS.filter((c) => !c.if || c.if.every((i) => !('flag' in i) || i.flag !== 'ch3_bell' || i.is === bell)).map((c) => c.id); expect(here('silent')).toContain('baker'); expect(here('silent')).not.toContain('townswoman'); expect(here('rung')).toContain('townswoman'); expect(here('rung')).not.toContain('baker');
  });
  it('nobody stands on anybody else, or outside the camp', () => {
    const spots = [...CAMPERS.filter((c) => c.id !== 'townswoman').map((c): [number, number] => [c.at[0], c.at[2]]), ...FOLK.map((f): [number, number] => [f[1], f[2]]), ...GAPS.flatMap((g) => HELPER_IDS.map((_, n): [number, number] => { const p = postAt(g.id, n); return [p[0], p[2]]; }))];
    spots.forEach(([x, z], i) => { expect(keepInCamp(x, z)).toBeNull(); for (const [x2, z2] of spots.slice(i + 1)) expect(Math.hypot(x - x2, z - z2), `${x},${z} and ${x2},${z2}`).toBeGreaterThan(0.6); });
  });
  it('is level where people walk, with hills round it', () => { for (const [x, z] of [[KX, 0], [CAMP.minX, CAMP.minZ], [STONE.minX, STONE.minZ]]) expect(campHeight(x, z)).toBe(0); expect(campHeight(CAMP.maxX + 40, 0)).toBeGreaterThan(2); });
});

describe('beginning Chapter Five', () => {
  const finished = () => { const d = readyMade(4); d.stats.level = 13; d.gold = 71; Object.assign(d.flags, { chapter_four_complete: true, cat_name: 'Mr Tibbs', ch3_bell: 'silent', corin_saved: true }); return d; };
  it('carries everything over, and leaves the old save as it was', () => { const old = finished(), before = JSON.stringify(old), d = carryOver(old); expect([d.chapter, d.stats.level, d.gold, d.flags.cat_name, d.flags.ch3_bell, d.flags.corin_saved]).toEqual([5, 13, 71, 'Mr Tibbs', 'silent', true]); expect(d.player.x).toBeGreaterThan(3900); expect(JSON.stringify(old)).toBe(before); });
  it('needs a finished Chapter Four, or offers a ready-made Kael who does not know what became of Corin', () => { expect(canCarryOver(readyMade(4))).toBe(false); expect(canCarryOver(finished())).toBe(true); const d = readyMade(5); expect(d.chapter).toBe(5); expect(d.flags.corin_saved || d.flags.corin_lost).toBeFalsy(); expect(parseSave(JSON.stringify(d))?.chapter).toBe(5); });
});
