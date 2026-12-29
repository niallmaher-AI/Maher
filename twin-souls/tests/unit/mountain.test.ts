import { KAELS, measure } from '../tools/fights';
import { describe, expect, it } from 'vitest';
import { CombatManager } from '../../src/combat/CombatManager';
import { CELL, GATHERING, LEVEL_HEIGHT, MAX_SPAN, PIECES, RAMP_RISE } from '../../src/data/buildables';
import { buildAreaAt } from '../../src/data/buildAreas';
import { ITEMS } from '../../src/data/items';
import { INTERACTIONS, TRIGGERS } from '../../src/data/interactions';
import { KERROW, MOUNTAIN_INTERACTIONS, MOUNTAIN_PATROLS, MOUNTAIN_PILES, MOUNTAIN_QUEST, MOUNTAIN_START, MOUNTAIN_TRIGGERS } from '../../src/data/mountain';
import { CAIRNHOLD_DIALOGUE, CAIRNHOLD_PILES } from '../../src/data/cairnhold';
import { CAIRNHOLD, twinsJoined, WARD } from '../../src/world/CairnholdShape';
import { canCarryOver, carryOver, readyMade } from '../../src/game/Chapters';
import { GameState, newGame } from '../../src/game/GameState';
import { parseSave } from '../../src/game/SaveManager';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { GATE, halfWidth, keepInPass, LEDGE, mountainHeight, RAVINE, roadX } from '../../src/world/MountainShape';

describe('the shape of Cairn Pass', () => {
  it('has level banks and a deep gorge, a whole number of building squares wide', () => {
    for (let x = roadX(0) - 8; x <= roadX(0) + 8; x += 0.5) for (const z of [RAVINE.south - 2, RAVINE.south, RAVINE.north, RAVINE.north + 2]) expect(mountainHeight(x, z)).toBeCloseTo(RAVINE.bank, 5);
    for (let z = RAVINE.south + 0.5; z < RAVINE.north; z += 0.5) expect(mountainHeight(1001, z)).toBeLessThan(RAVINE.bank - 10);
    expect((RAVINE.north - RAVINE.south) / 2).toBeLessThanOrEqual(5); // A bridge can hang this many squares from one bank.
  });
  it('puts the ledge on building lines, two ladders high', () => { expect(LEDGE.maxX % 2).toBe(0); expect(LEDGE.top - LEDGE.foot).toBe(5); });
  it('keeps Kael between the cliffs, and leaves him alone on the road', () => {
    for (let z = -90; z < 80; z += 3) { expect(keepInPass(roadX(z), z)).toBeNull(); const back = keepInPass(roadX(z) + 60, z)!; expect(Math.abs(back.x - roadX(z))).toBeLessThan(halfWidth(z)); }
  });
  it('never asks Kael to climb a step on the road', () => { for (let z = MOUNTAIN_START.z; z < GATE.z; z += 0.25) if (z < RAVINE.south - 0.5 || z > RAVINE.north + 0.5) expect(Math.abs(mountainHeight(roadX(z + 0.25), z + 0.25) - mountainHeight(roadX(z), z))).toBeLessThan(0.3); });
});

describe('Chapter Two story data', () => {
  it('uses real items, and names nothing twice', () => {
    for (const i of MOUNTAIN_INTERACTIONS) { i.do?.forEach((e) => { if ('give' in e) expect(ITEMS[e.give], e.give).toBeDefined(); }); if (i.read?.body.startsWith('@')) expect(ITEMS[i.read.body.slice(1)].body).toBeTruthy(); }
    const ids = [...INTERACTIONS, ...TRIGGERS, ...MOUNTAIN_INTERACTIONS, ...MOUNTAIN_TRIGGERS].map((i) => i.id); expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(MOUNTAIN_QUEST.map((q) => q.done)).size).toBe(MOUNTAIN_QUEST.length);
  });
  it('leaves more than twice the timber that the bridge needs, all on the near side and in reach', () => {
    const need = (RAVINE.north - RAVINE.south) / 2 * (PIECES.bridge.cost.timber ?? 0), near = MOUNTAIN_PILES.filter((p) => p.material === 'timber' && p.z < RAVINE.south);
    expect(near.length * GATHERING.timberPile.timber).toBeGreaterThan(need * 2);
    for (const p of MOUNTAIN_PILES) { expect(keepInPass(p.x, p.z), p.id).toBeNull(); expect(mountainHeight(p.x, p.z)).toBeCloseTo(50, 1); }
  });
  it('allows building across the gorge and at the ledge, but not in front of the gate or at the bottom', () => {
    expect(buildAreaAt(1001, 5, 50)?.id).toBe('cairn_pass'); expect(buildAreaAt(989, 31, 50)?.id).toBe('cairn_pass');
    expect(buildAreaAt(1001, 5, RAVINE.bed + 1)).toBeUndefined(); expect(buildAreaAt(KERROW[0], KERROW[2], 54)).toBeUndefined();
    expect(buildAreaAt(0, 0, 0)?.id).toBe('harrowmere');
  });
});

describe('beginning Chapter Two', () => {
  const finished = () => { const d = newGame(); d.stats.level = 6; d.gold = 91; d.inventory.hauberk = 1; d.built = [['floor', 1, 1, 0, 0]] as typeof d.built; Object.assign(d.flags, { chapter_complete: true, corin_lost: true }); return d; };
  it('brings level, things and gold, and leaves the first save as it was', () => {
    const old = finished(), before = JSON.stringify(old), d = carryOver(old);
    expect([d.chapter, d.stats.level, d.gold, d.inventory.hauberk, d.flags.corin_fate, d.built.length]).toEqual([2, 6, 91, 1, 'lost', 0]); expect(JSON.stringify(old)).toBe(before);
  });
  it('needs a finished Chapter One', () => { expect(canCarryOver(newGame())).toBe(false); expect(canCarryOver(null)).toBe(false); expect(canCarryOver(finished())).toBe(true); });
  it('offers a ready-made Kael, who knows nothing of Corin', () => { const d = readyMade(); expect([d.chapter, d.stats.level, d.skills.length, d.flags.corin_fate]).toEqual([2, 4, 4, 'unknown']); });
  it('reads saves from before Chapter Two as Chapter One', () => { const old = JSON.parse(JSON.stringify(newGame())); delete old.chapter; expect(parseSave(JSON.stringify(old))?.chapter).toBe(1); });
});

describe('the nameless dead of the pass', () => {
  const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const play = (seed: number, skill: 'good' | 'ordinary', careful: boolean, patrol = 0) => {
    const state = new GameState(); state.data = readyMade(); const inventory = new Inventory(state), stats = new PlayerStats(state, inventory); stats.clampHealth();
    const c = new CombatManager(MOUNTAIN_PATROLS[patrol].members, { stats, energy: new SpiritEnergy(state, inventory), inventory, souls: new TwinSouls(state) }, {}, seeded(seed), undefined, () => 'normal');
    const choose = () => (stats.health < 45 && inventory.count('potion') ? 'potion' : careful && c.enemies.some((e) => e.health > 0 && e.intent.heavy) ? 'defend' : 'attack');
    for (let i = 0; i < 60 && c.outcome === 'ongoing'; i++) if (!c.act(choose(), 0, () => skill).length) c.act('defend', 0, () => skill);
    return { won: c.outcome === 'victory', lost: stats.maxHealth - stats.health };
  };
  const many = (skill: 'good' | 'ordinary', careful: boolean, patrol = 0) => Array.from({ length: 200 }, (_, i) => play((i + 1) * 7919, skill, careful, patrol));
  // These players never use the swords' powers. With them, see `npm run fights`.
  it('good timing alone is not enough on Normal, but good timing with the swords\' powers is', () => { expect(many('good', true).filter((x) => x.won).length).toBeLessThan(100); const r = measure(MOUNTAIN_PATROLS[0].members, KAELS.readyMade, 'good', 'normal', { times: 300 }); expect(r.won).toBeGreaterThan(0.95); expect(r.cost).toBeGreaterThan(0.4); });
  it('neither timing nor powers is not enough on Normal', () => { expect(many('ordinary', true).filter((x) => x.won).length).toBeLessThan(100); });
  it('the pair on the bastion can be beaten with the ready-made Kael', () => { expect(measure(MOUNTAIN_PATROLS[1].members, KAELS.readyMade, 'good', 'normal', { times: 300 }).won).toBeGreaterThan(0.9); });
});

describe('Cairnhold', () => {
  it('has building faces on even lines, and gaps and heights that the pieces fit', () => {
    for (const [name, p] of Object.entries(CAIRNHOLD)) { for (const v of [p.minX, p.maxX, p.minZ, p.maxZ]) expect(v % 2, name).toBe(0); }
    const { westTwin: w, eastTwin: e, eastWall, eastTower, shelf, highTower, bastion, granary } = CAIRNHOLD, span = MAX_SPAN * CELL;
    expect(e.minX - w.maxX).toBeLessThanOrEqual(span); expect(eastTower.minZ - eastWall.maxZ - CELL).toBeLessThanOrEqual(span); expect(shelf.minZ - eastTower.maxZ).toBeLessThanOrEqual(span); expect(eastTower.top - eastWall.top).toBe(RAMP_RISE);
    for (const rise of [w.top - bastion.top, highTower.top - shelf.top, granary.top - WARD.y]) expect(rise % LEVEL_HEIGHT).toBe(0);
  });
  it('is flat, and lets Kael stand everywhere he is meant to', () => {
    for (let x = 974; x <= 1028; x += 3) for (let z = 88; z <= 136; z += 3) { expect(mountainHeight(x, z)).toBeCloseTo(WARD.y, 5); expect(keepInPass(x, z), `${x},${z}`).toBeNull(); }
    for (const p of CAIRNHOLD_PILES) expect(buildAreaAt(p.x, p.z, WARD.y)?.id, p.id).toBe('cairnhold');
  });
  it('gives enough timber for every climb without spending gold', () => {
    const { bridge, ramp, ladder } = PIECES, need = 1 * ladder.cost.timber! + 2 * ladder.cost.timber! + 4 * bridge.cost.timber! + ramp.cost.timber! + 4 * bridge.cost.timber! + 4 * ladder.cost.timber!;
    expect(CAIRNHOLD_PILES.filter((p) => p.material === 'timber').length * GATHERING.timberPile.timber).toBeGreaterThanOrEqual(need / 2); // Pieces can be taken down and used again, so half is plenty.
  });
  it('knows when the hall towers are joined', () => {
    const top = CAIRNHOLD.westTwin.top; expect(twinsJoined(() => WARD.y)).toBe(false); expect(twinsJoined((_x, z) => (z === 131 ? top + 0.12 : WARD.y))).toBe(true); expect(twinsJoined((x, z) => (z === 131 && x < 1002 ? top + 0.12 : WARD.y))).toBe(false);
  });
  it('sells no gear: only supplies and rumours', () => {
    const sold = Object.values(CAIRNHOLD_DIALOGUE.pell.nodes).flatMap((n) => n.choices ?? []).filter((c) => c.do?.some((e) => 'gold' in e && e.gold < 0)); expect(sold.length).toBeGreaterThan(6);
    for (const c of sold) { const price = c.do!.find((e) => 'gold' in e) as { gold: number }; expect(c.if).toContainEqual({ gold: -price.gold }); for (const e of c.do!) if ('give' in e) expect(ITEMS[e.give].slots).toBeUndefined(); }
  });
  it('joins every conversation up: each answer leads somewhere, and the debt is never mentioned', () => {
    for (const [id, c] of Object.entries(CAIRNHOLD_DIALOGUE)) for (const n of [...c.start.map((x) => x.node), ...Object.values(c.nodes).flatMap((x) => [x.to, ...(x.choices ?? []).map((y) => y.to)])]) if (n) expect(c.nodes[n], `${id}: ${n}`).toBeDefined();
    expect(JSON.stringify(CAIRNHOLD_DIALOGUE)).not.toMatch(/\b(debt|owes?|owed)\b/i);
  });
});

describe('building starts in Chapter Two', () => {
  it('teaches gathering first, then the bridge', () => {
    const steps = MOUNTAIN_QUEST.map((q) => q.id); expect(steps.indexOf('m_gather')).toBe(steps.indexOf('m_bridge') - 1);
    expect(MOUNTAIN_QUEST.find((q) => q.id === 'm_bridge')!.objective).toContain('{build}');
  });
  it('keeps houses and materials in a Chapter One save from an earlier version', () => {
    const old = newGame(); old.built = [['floor', 1, 1, 0, 0]] as typeof old.built; old.gathered = ['timber:smithy']; old.inventory.timber = 9; const read = parseSave(JSON.stringify(old))!;
    expect([read.chapter, read.built.length, read.gathered.length, read.inventory.timber]).toEqual([1, 1, 1, 9]);
  });
});
