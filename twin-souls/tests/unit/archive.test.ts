import { describe, expect, it } from 'vitest';
import { archivistRule } from '../../src/combat/BossRules';
import { CombatManager } from '../../src/combat/CombatManager';
import { ARCHIVE_DECISIONS, ARCHIVE_FINDS, ARCHIVE_INTERACTIONS, ARCHIVE_PATROLS, ARCHIVE_PLACES, ARCHIVE_QUEST, ARCHIVE_STORIES, ARCHIVE_TRIGGERS, HESPER_AT, IDLE_ALLY, KEEPER_AT, PELL_AT, PELL_IN } from '../../src/data/archive';
import { ARCHIVE_DIALOGUE, ARCHIVE_PARLEY } from '../../src/data/archiveTalk';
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
import { CATALOGUE, catalogueRight, LADLES, LETTERS, LETTERS_START, lettersRight, pourWax, readLetters, readWax, readWheels, swapLetters, turnWheel, WAX_MOVES, WAX_START, waxReady, waxSteps, WHEELS_START, writeWax } from '../../src/story/ArchivePuzzles';
import { whoLeaves } from '../../src/story/Legacy';
import { archiveHeight, CLIPS, JETTY, keepOnGreywater, onArchiveFloor, ROCK_Z, WHEELS } from '../../src/world/ArchiveShape';

const TALK = { ...ARCHIVE_DIALOGUE, ...ARCHIVE_PARLEY };
const effects = () => [...ARCHIVE_INTERACTIONS, ...ARCHIVE_TRIGGERS].flatMap((i) => i.do ?? []).concat(Object.values(TALK).flatMap((t) => Object.values(t.nodes)).flatMap((n) => [...(n.do ?? []), ...(n.choices ?? []).flatMap((c) => c.do ?? [])]));

const battle = (unwritten = 0, flags: Record<string, string | boolean> = {}) => {
  const state = new GameState(); state.data = readyMade(6); Object.assign(state.data.flags, flags); const inventory = new Inventory(state), stats = new PlayerStats(state, inventory); stats.restore();
  return new CombatManager(['archivist'], { stats, energy: new SpiritEnergy(state, inventory), inventory, souls: new TwinSouls(state) }, archivistRule(unwritten), () => 0.5, undefined, () => 'story');
};

describe('the red wax', () => {
  it('can be measured from any state, in six pours from the start', () => {
    expect(waxSteps(WAX_START)).toHaveLength(6);
    for (let big = 0; big <= LADLES.big; big++) for (let small = 0; small <= LADLES.small; small++) { let w = { big, small }; for (const m of waxSteps(w)) w = pourWax(w, m); expect(waxReady(w), `${big},${small}`).toBe(true); }
  });
  it('never holds more than the ladles do, and never makes wax out of nothing', () => {
    for (let big = 0; big <= 5; big++) for (let small = 0; small <= 3; small++) for (const m of WAX_MOVES) { const w = pourWax({ big, small }, m); expect(readWax(writeWax(w))).toEqual(w); if (m.includes('_to_')) expect(w.big + w.small).toBe(big + small); }
  });
  it('damaged saves start again', () => { for (const s of [undefined, '', '9,1', '4', true]) expect(readWax(s)).toEqual(WAX_START); });
});

describe('the five letters', () => {
  it('begin in the wrong order, and four exchanges at most put them right', () => {
    let on = [...LETTERS_START], n = 0; expect(lettersRight(on)).toBe(false);
    while (!lettersRight(on)) { const i = on.findIndex((l, k) => l !== k); on = swapLetters(on, i, on.indexOf(i)); n++; } expect(n).toBeLessThanOrEqual(4); expect(CLIPS).toHaveLength(LETTERS.length);
  });
  it('damaged saves start again', () => { for (const s of [undefined, '0,1,2', '0,0,1,2,3', 'x']) expect(readLetters(s)).toEqual(LETTERS_START); expect(readLetters('0,1,2,3,4')).toEqual([0, 1, 2, 3, 4]); });
});

describe('the catalogue', () => {
  it('begins wrong on every wheel, turns all the way round, and has one answer', () => {
    WHEELS_START.forEach((k, i) => expect(k).not.toBe(CATALOGUE[i].answer)); expect(WHEELS).toHaveLength(CATALOGUE.length); expect(catalogueRight(CATALOGUE.map((w) => w.answer))).toBe(true);
    CATALOGUE.forEach((w, i) => { let at = [...WHEELS_START]; for (let n = 0; n < w.words.length; n++) at = turnWheel(at, i); expect(at).toEqual(WHEELS_START); });
  });
  it('damaged saves start again', () => { for (const s of [undefined, '1,2', '7,0,0']) expect(readWheels(s)).toEqual(WHEELS_START); });
});

describe('the Archivist', () => {
  it('opens the page about what Kael did last, and stops most of it the second time', () => {
    const c = battle(); expect(c.rule.status!(c)).toContain('She will turn to the page'); c.act('attack', 0); const first = c.enemies[0].maxHealth - c.enemies[0].health; expect(c.rule.status!(c)).toContain('open. Do something else');
    const before = c.enemies[0].health; c.act('attack', 0); expect(before - c.enemies[0].health).toBeLessThan(first * 0.7);
  });
  it('shuts every page, and does not strike, when she is told something that is not written down', () => {
    const c = battle(); c.act('attack', 0); const health = c.player.stats.health; c.act('tell', 0); expect(c.player.stats.health).toBe(health); expect(c.rule.status!(c)).toContain('Every page is shut');
    expect(c.actions().find((a) => a.id === 'tell')!.blocked).toBeTruthy();
  });
  it('can be told more by a Kael who has done more', () => { const c = battle(2); for (let i = 0; i < 3; i++) { expect(c.actions().find((a) => a.id === 'tell')!.blocked).toBeFalsy(); c.act('tell', 0); } expect(c.actions().find((a) => a.id === 'tell')!.blocked).toBeTruthy(); });
});

describe('the sword that goes', () => {
  const kael = (flags: Record<string, string>) => { const d = readyMade(6); for (const f of ['ch3_bell', 'u_choice', 'guard_fate', 'camp_dead', 'marshal_fate']) delete d.flags[f]; Object.assign(d.flags, flags); return d; };
  it('is the one that Kael has listened to least, and a tie is settled by what he did with the truth', () => {
    expect(whoLeaves(kael({ camp_dead: 'in', truth_out: 'held' }))).toBe('umbra'); expect(whoLeaves(kael({ camp_dead: 'out', truth_out: 'published' }))).toBe('solara');
    expect(whoLeaves(kael({ archivist_fate: 'spared', truth_out: 'published' }))).toBe('solara'); expect(whoLeaves(kael({ archivist_fate: 'slain', truth_out: 'held' }))).toBe('umbra');
  });
  it('takes her powers with her, and only hers', () => {
    const powers = (left?: string) => battle(0, left ? { sword_left: left } : {}).actions().map((a) => a.id).filter((i) => /^(solara|umbra)_/.test(i)), all = powers();
    expect(all.some((p) => p.startsWith('solara'))).toBe(true); expect(all.some((p) => p.startsWith('umbra'))).toBe(true); for (const gone of ['solara', 'umbra']) expect(powers(gone)).toEqual(all.filter((p) => !p.startsWith(gone)));
  });
});

describe('Chapter Six story data', () => {
  it('uses real items, enemies and conversations', () => {
    for (const e of effects()) if ('give' in e) expect(ITEMS[e.give], e.give).toBeDefined();
    for (const i of ARCHIVE_INTERACTIONS) { if (i.talk) expect(DIALOGUE[i.talk], i.talk).toBeDefined(); if (i.read?.body.startsWith('@')) expect(ITEMS[i.read.body.slice(1)].body).toBeTruthy(); }
    for (const p of ARCHIVE_PATROLS) { expect(ARCHIVE_PARLEY[`parley_${p.id}`], p.id).toBeDefined(); for (const m of p.members) expect(ENEMIES[m], m).toBeDefined(); } expect(new Set(ARCHIVE_QUEST.map((q) => q.done)).size).toBe(ARCHIVE_QUEST.length);
  });
  it('every conversation leads only to parts that exist', () => { for (const [id, t] of Object.entries(TALK)) for (const to of [...t.start.map((s) => s.node), ...Object.values(t.nodes).flatMap((n) => [n.to, ...(n.choices ?? []).map((c) => c.to)])]) if (to) expect(t.nodes[to], `${id}.${to}`).toBeDefined(); });
  it('the list at the end names decisions and finds that exist', () => {
    const made = new Set([...effects().flatMap((e) => ('decision' in e ? [e.decision] : [])), 'sword']); for (const d of ARCHIVE_DECISIONS) expect(made.has(d), d).toBe(true);
    for (const f of ARCHIVE_FINDS) expect(ARCHIVE_INTERACTIONS.some((i) => `used_${i.id}` === f && i.secret), f).toBe(true); expect(ARCHIVE_INTERACTIONS.filter((i) => i.secret)).toHaveLength(ARCHIVE_FINDS.length);
  });
  it('every flag that ends a side story is set by something', () => { const set = new Set([...effects().flatMap((e) => ('set' in e ? [e.set] : [])), 'gw_light_lit']); for (const s of ARCHIVE_STORIES) expect(set.has(s.done), s.done).toBe(true); });
  it('everything to use, everybody and every place is on ground that Kael can reach', () => {
    const ok = (x: number, y: number, z: number, what: string) => { const jetty = x >= JETTY.minX && x <= JETTY.maxX && z <= JETTY.maxZ; expect(Math.abs((jetty ? 0.1 : archiveHeight(x, z)) - y), what).toBeLessThan(0.6); if (z > ROCK_Z) expect(onArchiveFloor(x, z), what).toBe(true); else expect(keepOnGreywater(x, z), what).toBeNull(); };
    for (const i of [...ARCHIVE_INTERACTIONS, ...ARCHIVE_TRIGGERS]) ok(...i.at, i.id); for (const [i, p] of [HESPER_AT, PELL_AT, PELL_IN, KEEPER_AT, IDLE_ALLY.idony, IDLE_ALLY.corin].entries()) ok(p[0], p[1], p[2], `person ${i}`);
    for (const p of ARCHIVE_PATROLS) for (const [x, z] of p.route) ok(x, p.y, z, p.id); for (const p of ARCHIVE_PLACES) if (p.z > ROCK_Z) expect(onArchiveFloor(p.x, p.z), p.id).toBe(true);
  });
});

describe('beginning Chapter Six', () => {
  const finished = () => { const d = readyMade(5); d.stats.level = 15; d.gold = 52; Object.assign(d.flags, { chapter_five_complete: true, cat_name: 'Mr Tibbs', camp_dead: 'in', marshal_fate: 'spared' }); return d; };
  it('carries everything over, and leaves the old save as it was', () => { const old = finished(), before = JSON.stringify(old), d = carryOver(old); expect([d.chapter, d.stats.level, d.gold, d.flags.cat_name, d.flags.camp_dead, d.flags.marshal_fate]).toEqual([6, 15, 52, 'Mr Tibbs', 'in', 'spared']); expect(d.player.x).toBe(5000); expect(JSON.stringify(old)).toBe(before); });
  it('needs a finished Chapter Five, or offers a ready-made Kael with both his swords', () => { expect(canCarryOver(readyMade(5))).toBe(false); expect(canCarryOver(finished())).toBe(true); const d = readyMade(6); expect(d.chapter).toBe(6); expect(d.flags.sword_left).toBeUndefined(); expect(parseSave(JSON.stringify(d))?.chapter).toBe(6); });
});
