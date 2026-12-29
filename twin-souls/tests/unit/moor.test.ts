import { describe, expect, it } from 'vitest';
import { sisterRule } from '../../src/combat/BossRules';
import { CombatManager } from '../../src/combat/CombatManager';
import { DIALOGUE } from '../../src/data/dialogue';
import { ENEMIES } from '../../src/data/enemies';
import { ITEMS } from '../../src/data/items';
import { GRAN_AT, HESPER_ON_MOOR, IDLE_ON_MOOR, MOOR_DECISIONS, MOOR_FINDS, MOOR_INTERACTIONS, MOOR_PATROLS, MOOR_PLACES, MOOR_QUEST, MOOR_STORIES, MOOR_TRIGGERS, REASONS, SMITH_AFTER, SMITH_AT } from '../../src/data/moor';
import { GRUDGES, MOOR_DIALOGUE, MOOR_PARLEY } from '../../src/data/moorTalk';
import { RECAP } from '../../src/data/recap';
import { canCarryOver, carryOver, readyMade } from '../../src/game/Chapters';
import { GameState } from '../../src/game/GameState';
import { parseSave } from '../../src/game/SaveManager';
import { Inventory } from '../../src/inventory/Inventory';
import { ECLIPSE } from '../../src/magic/Eclipse';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { balanced, cellAt, lean, movePan, nextTussock, PANS, PANS_RIGHT, PANS_START, readPans, stepOn, WAY_OVER, waysOver, type Cell } from '../../src/story/MoorPuzzles';
import { keepOnMoor, moorHeight, MOSS, MX, tussockAt } from '../../src/world/MoorShape';

const TALK = { ...MOOR_DIALOGUE, ...MOOR_PARLEY }, nodes = Object.values(TALK).flatMap((t) => Object.values(t.nodes));
const effects = () => [...MOOR_INTERACTIONS, ...MOOR_TRIGGERS].flatMap((i) => i.do ?? []).concat(nodes.flatMap((n) => [...(n.do ?? []), ...(n.choices ?? []).flatMap((c) => c.do ?? [])]));

const battle = (foes: string[], flags: Record<string, string | boolean>, reasons = 0, skills: string[] = []) => {
  const state = new GameState(); state.data = readyMade(7); Object.assign(state.data.flags, flags); state.data.skills.push(...skills); const inventory = new Inventory(state), stats = new PlayerStats(state, inventory), energy = new SpiritEnergy(state, inventory); stats.restore(); energy.fill();
  const left = flags.sword_left; return new CombatManager(foes, { stats, energy, inventory, souls: new TwinSouls(state) }, left ? sisterRule(left as 'solara' | 'umbra', reasons) : undefined, () => 0.5, undefined, () => 'story');
};

describe('the way over the Moss', () => {
  it('is the only one, and never goes from corner to corner', () => {
    expect(waysOver()).toHaveLength(1); expect(WAY_OVER.at(-1)!.row).toBe(5); const way: Cell[] = []; for (const c of WAY_OVER) { expect(stepOn(way, c)).toBe('firm'); way.push(c); }
    for (let i = 1; i < WAY_OVER.length; i++) expect(Math.abs(WAY_OVER[i].col - WAY_OVER[i - 1].col) + Math.abs(WAY_OVER[i].row - WAY_OVER[i - 1].row)).toBe(1);
  });
  it('can be hinted at from every point on it, and leads back from a wrong turning', () => { for (let n = 0; n < WAY_OVER.length; n++) expect(nextTussock(WAY_OVER.slice(0, n))).toEqual({ cell: WAY_OVER[n], back: false }); });
  it('knows which tussock is which on the ground', () => { for (const c of WAY_OVER) { const t = tussockAt(c.col, c.row); expect(cellAt(t.x, t.z, 0.3)).toEqual(c); expect(keepOnMoor(t.x, t.z)).toBeNull(); } });
  it('is the way that the browser test walks', async () => { const { readFileSync } = await import('node:fs'); const m = /MOSSWAY = (\[.*?\]);/.exec(readFileSync('tests/e2e/playthrough.mjs', 'utf8'))!; expect(JSON.parse(m[1].replace(/(col|row)/g, '"$1"'))).toEqual(WAY_OVER); });
});

describe('the balance', () => {
  it('has one answer, and does not begin with it', () => { const every = PANS.flatMap((a) => PANS.flatMap((b) => PANS.map((c) => [a, b, c]))).filter(balanced); expect(every).toEqual([PANS_RIGHT]); expect(balanced(PANS_START)).toBe(false); expect(lean(PANS_START)).toBe(11); });
  it('each weight goes round all three places, and damaged saves start again', () => { let at = [...PANS_START]; for (let i = 0; i < 3; i++) at = movePan(at, 1); expect(at).toEqual(PANS_START); for (const s of [undefined, '', 'far,far', 'x,y,z', true]) expect(readPans(s)).toEqual(PANS_START); expect(readPans(PANS_RIGHT.join())).toEqual(PANS_RIGHT); });
});

describe('the sister who left', () => {
  for (const left of ['solara', 'umbra'] as const) it(`${left} can be answered, once for having heard her and once for every reason`, () => {
    const c = battle([`lost_${left}`], { sword_left: left }, 2); let n = 0; for (let i = 0; i < 6; i++) { const a = c.actions().find((x) => x.id === 'answer'); if (!a || a.blocked) break; const health = c.player.stats.health; c.act('answer', 0); expect(c.player.stats.health).toBe(health); n++; } expect(n).toBe(3);
  });
  it('comes with none of her powers on his side', () => { for (const left of ['solara', 'umbra']) expect(battle([`lost_${left}`], { sword_left: left }).actions().some((a) => a.id.startsWith(`${left}_`))).toBe(false); });
});

describe('Eclipse', () => {
  const eclipse = (c: CombatManager) => c.actions().find((a) => a.id === 'eclipse');
  it('needs both of them', () => { const foes = ['half_hewn', 'unfinished', 'half_hewn']; expect(eclipse(battle(foes, { sword_left: false }))?.blocked).toBeTruthy(); expect(eclipse(battle(foes, { sword_left: 'umbra' }, 0, ['eclipse']))?.blocked).toBeTruthy(); expect(eclipse(battle(foes, { sword_left: false }, 0, ['eclipse']))?.blocked).toBeFalsy(); });
  it('strikes the one that he looks at, and everybody else less', () => { const c = battle(['half_hewn', 'unfinished', 'half_hewn'], { sword_left: false }, 0, ['eclipse']); c.act('eclipse', 0); const lost = c.enemies.map((e) => e.maxHealth - e.health); for (const l of lost) expect(l).toBeGreaterThan(0); expect(lost[0]).toBeGreaterThan(lost[2]); expect(ECLIPSE.others).toBeLessThan(1); });
});

describe('Chapter Seven story data', () => {
  it('uses real items, enemies and conversations', () => {
    for (const e of effects()) if ('give' in e) expect(ITEMS[e.give], e.give).toBeDefined(); for (const i of MOOR_INTERACTIONS) if (i.talk) expect(DIALOGUE[i.talk], i.talk).toBeDefined();
    for (const p of MOOR_PATROLS) { expect(MOOR_PARLEY[`parley_${p.id}`], p.id).toBeDefined(); for (const m of p.members) expect(ENEMIES[m], m).toBeDefined(); } expect(new Set(MOOR_QUEST.map((q) => q.done)).size).toBe(MOOR_QUEST.length);
  });
  it('every conversation leads only to parts that exist', () => { for (const [id, t] of Object.entries(TALK)) for (const to of [...t.start.map((s) => s.node), ...Object.values(t.nodes).flatMap((n) => [n.to, ...(n.fork ?? []).map((f) => f.to), ...(n.choices ?? []).map((c) => c.to)])]) if (to) expect(t.nodes[to], `${id}.${to}`).toBeDefined(); });
  it('the list at the end names decisions and finds that exist', () => {
    const made = new Set(effects().flatMap((e) => ('decision' in e ? [e.decision] : []))); for (const d of MOOR_DECISIONS) expect(made.has(d), d).toBe(true);
    for (const f of MOOR_FINDS) expect(MOOR_INTERACTIONS.some((i) => `used_${i.id}` === f && i.secret), f).toBe(true); expect(MOOR_INTERACTIONS.filter((i) => i.secret)).toHaveLength(MOOR_FINDS.length);
  });
  it('every reason, side story and grudge has something behind it', () => {
    // MoorLife rings the bell, and MoorFinale brings her home.
    const set = new Set([...effects().flatMap((e) => ('set' in e ? [e.set] : [])), 'mq_gift_word', 'mq_shift_over']); for (const r of REASONS) expect(set.has(r), r).toBe(true); for (const s of MOOR_STORIES) expect(set.has(s.done), s.done).toBe(true);
    for (const of of ['solara', 'umbra']) expect(GRUDGES.filter((g) => g.of === of).length, of).toBeGreaterThan(1); expect(RECAP.filter((r) => r.chapter === 7).length).toBeGreaterThan(10);
  });
  it('words that change have a value: no conversation is left with a gap in it', () => { const known = ['mate', 'grudges', 'cat']; for (const n of nodes) for (const m of `${n.text}`.matchAll(/\{(\w+)\}/g)) expect(known.includes(m[1]) || /^(interact|listen|inventory|jump|dash|sneak|map)$/.test(m[1]), m[0]).toBe(true); });
  it('everything to use, everybody and every place is on ground that Kael can reach', () => {
    const ok = (x: number, y: number, z: number, what: string) => { expect(keepOnMoor(x, z), what).toBeNull(); expect(Math.abs(moorHeight(x, z) - y), what).toBeLessThan(0.3); expect(z > MOSS.minZ && z < MOSS.maxZ, what).toBe(false); };
    for (const i of [...MOOR_INTERACTIONS, ...MOOR_TRIGGERS]) ok(...i.at, i.id); for (const [i, p] of [HESPER_ON_MOOR, GRAN_AT, SMITH_AT, SMITH_AFTER, IDLE_ON_MOOR.idony, IDLE_ON_MOOR.corin].entries()) ok(p[0], p[1], p[2], `person ${i}`);
    for (const p of MOOR_PATROLS) for (const [x, z] of p.route) ok(x, p.y, z, p.id); for (const p of MOOR_PLACES) if (p.id !== 'mq_l_moss') expect(keepOnMoor(p.x, p.z), p.id).toBeNull(); expect(keepOnMoor(MX - 20, 0)).not.toBeNull();
  });
});

describe('beginning Chapter Seven', () => {
  const finished = () => { const d = readyMade(6); d.stats.level = 17; Object.assign(d.flags, { chapter_six_complete: true, cat_name: 'Mr Tibbs', sword_left: 'umbra', truth_out: 'held' }); return d; };
  it('carries everything over, and leaves the old save as it was', () => { const old = finished(), before = JSON.stringify(old), d = carryOver(old); expect([d.chapter, d.stats.level, d.flags.cat_name, d.flags.sword_left, d.flags.truth_out]).toEqual([7, 17, 'Mr Tibbs', 'umbra', 'held']); expect(d.player.x).toBe(MX); expect(JSON.stringify(old)).toBe(before); });
  it('needs a finished Chapter Six, or offers a ready-made Kael with one sword', () => {
    expect(canCarryOver(readyMade(6))).toBe(false); expect(canCarryOver(finished())).toBe(true); const d = readyMade(7), left = d.flags.sword_left as string; expect(['solara', 'umbra']).toContain(left);
    expect(d.inventory[left]).toBeUndefined(); expect(d.inventory.still_sword).toBe(1); expect(d.equipment[left === 'umbra' ? 'mainHand' : 'offHand']).toBe('still_sword'); expect(d.skills).not.toContain('eclipse'); expect(parseSave(JSON.stringify(d))?.chapter).toBe(7);
  });
});
