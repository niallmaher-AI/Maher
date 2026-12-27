import { describe, expect, it } from 'vitest';
import { BOSS, fallenKingRule, oldKingRule } from '../../src/combat/BossRules';
import { CombatManager } from '../../src/combat/CombatManager';
import { ALLIES, allyWith } from '../../src/data/allies';
import { BOY_AT, FALLEN_DECISIONS, FALLEN_FINDS, FALLEN_INTERACTIONS, FALLEN_PATROLS, FALLEN_PLACES, FALLEN_QUEST, FALLEN_START, FALLEN_STORIES, FALLEN_TRIGGERS, IDONY_AT, LAMPLIGHTER_AT, SQUARE_AT } from '../../src/data/fallen';
import { FALLEN_DIALOGUE, FALLEN_PARLEY, WISH_LINES } from '../../src/data/fallenTalk';
import { DIALOGUE } from '../../src/data/dialogue';
import { ENEMIES } from '../../src/data/enemies';
import { ITEMS } from '../../src/data/items';
import { HOPES } from '../../src/data/legacy';
import { RECAP } from '../../src/data/recap';
import { canCarryOver, carryOver, readyMade } from '../../src/game/Chapters';
import { GameState } from '../../src/game/GameState';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { calls, COMPANIES, everyPosting, HIDES, look, MOST_CALLS, nextTrade, POSTING_ANSWER, postingRight, POSTING_START, readPosting, readRound, ROUNDS, trade, unhappy } from '../../src/story/FallenPuzzles';
import { STATUES } from '../../src/world/CityShape';
import { GROUND, HIDING, LAMPS, POSTS, TABLES } from '../../src/world/FallenShape';
import { keepInCity } from '../../src/world/CityShape';

const TALK = { ...FALLEN_DIALOGUE, ...FALLEN_PARLEY }, nodes = Object.values(TALK).flatMap((t) => Object.values(t.nodes));
const effects = () => [...FALLEN_INTERACTIONS, ...FALLEN_TRIGGERS].flatMap((i) => i.do ?? []).concat(nodes.flatMap((n) => [...(n.do ?? []), ...(n.choices ?? []).flatMap((c) => c.do ?? [])]));
const battle = (foes: string[], rule: ReturnType<typeof oldKingRule>) => { const state = new GameState(); state.data = readyMade(9); const inventory = new Inventory(state), stats = new PlayerStats(state, inventory), energy = new SpiritEnergy(state, inventory); stats.restore(); energy.fill(); return new CombatManager(foes, { stats, energy, inventory, souls: new TwinSouls(state) }, rule, () => 0.5, undefined, () => 'story'); };

describe('the five loaves', () => {
  it('have one right order, and do not begin in it', () => { expect(everyPosting()).toHaveLength(120); expect(everyPosting().filter(postingRight)).toEqual([POSTING_ANSWER]); expect(POSTING_ANSWER).toEqual(['dead', 'sixty', 'harrowmere', 'camp', 'bakers']); expect(unhappy(POSTING_START).length).toBeGreaterThan(2); });
  it('need every one of the five wishes', () => { for (const c of COMPANIES) expect(everyPosting().filter((p) => unhappy(p).every((u) => u === c)).length, c).toBeGreaterThan(1); });
  it('can be put right from any order by following the hints', () => { for (let p of everyPosting()) { let n = 0; for (let t = nextTrade(p); t; t = nextTrade(p)) { p = trade(p, ...t); expect(++n).toBeLessThan(5); } expect(postingRight(p)).toBe(true); } });
  it('damaged saves start again', () => { for (const s of [undefined, '', 'dead,dead,camp,sixty,bakers', true]) expect(readPosting(s)).toEqual(POSTING_START); expect(readPosting(POSTING_ANSWER.join())).toEqual(POSTING_ANSWER); });
  it('the slate has a line for everybody', () => { for (const c of COMPANIES) expect(WISH_LINES[c]).toBeTruthy(); });
});

describe('the streets at dawn', () => {
  const good = { debt: 'guest', marshal_fate: 'spared', corin_saved: true, camp_dead: 'in', fk_lamps_done: true };
  it('all hold by themselves if every choice was the kind one', () => expect(calls(good)).toEqual([]));
  it('each choice matters to one street, and nobody has to run to more than two', () => {
    expect(calls({ ...good, debt: 'stood' })).toEqual(['dead']); expect(calls({ ...good, marshal_fate: 'slain' })).toEqual(['sixty']); expect(calls({ ...good, corin_saved: false })).toEqual(['harrowmere']); expect(calls({ ...good, camp_dead: 'out' })).toEqual(['camp']); expect(calls({ ...good, fk_lamps_done: false })).toEqual(['bakers']); expect(calls({ debt: 'stood' })).toHaveLength(MOST_CALLS);
    for (const c of COMPANIES) expect(FALLEN_DIALOGUE[`fk_call_${c}`], c).toBeDefined();
  });
});

describe('hide and seek', () => {
  it('says found, warmer or colder', () => { expect(look(0, 'edric', 0, null)).toBe('found'); expect(look(0, 'yew', 7, null)).toBe('cold'); expect(look(0, 'yew', 7, 12)).toBe('warmer'); expect(look(0, 'yew', 12, 7)).toBe('colder'); for (const r of ROUNDS) expect(HIDES).toContain(r); });
  it('damaged saves start again', () => { for (const s of [undefined, '', 'x', -1, 9, 1.5]) expect(readRound(s)).toBe(0); expect(readRound(2)).toBe(2); });
});

describe('the great fights', () => {
  it('the old King\'s guards stop when he falls', () => { const c = battle(['old_king', 'household_guard', 'household_guard'], oldKingRule()); c.enemies[0].health = 1; for (let i = 0; i < 6 && c.outcome === 'ongoing'; i++) { c.player.stats.restore(); c.act('attack', 0); } expect(c.outcome).toBe('victory'); expect(c.enemies[1].health).toBeGreaterThan(0); });
  it('a great blow that lands closes the crown, and one that is broken loosens it', () => {
    const run = (action: string) => { const c = battle(['fallen_king'], fallenKingRule()); for (let i = 0; i < 6; i++) { c.player.stats.restore(); c.player.energy.fill(); const heavy = !!c.enemies[0].intent.heavy; c.act(heavy ? action : 'defend', 0); if (heavy) break; } return c.rule.meter!.value; };
    expect(run('defend')).toBe(BOSS.crown.start + 1); expect(run('umbra_strike')).toBe(BOSS.crown.start - 1);
  });
  it('everything that is true can be said once, and costs him his turn', () => {
    const all = ['lamp', 'nursery', 'collar', 'truth', 'hand', 'annis', 'guard'], c = battle(['fallen_king'], fallenKingRule(all)); let n = 0;
    for (let i = 0; i < 9; i++) { const a = c.actions().find((x) => x.id === 'tell')!; if (a.blocked) break; const health = c.player.stats.health; expect(c.act('tell', 0).some((e) => e.t === 'text' && /undefined/.test(e.text))).toBe(false); expect(c.player.stats.health).toBe(health); n++; } expect(n).toBe(all.length); expect(c.rule.meter!.value).toBe(0);
  });
});

describe('Chapter Nine story data', () => {
  it('uses real items, enemies and conversations', () => {
    for (const e of effects()) if ('give' in e) expect(ITEMS[e.give], e.give).toBeDefined(); for (const a of ALLIES) if (a.talks?.[9]) expect(DIALOGUE[a.talks[9]]).toBeDefined(); expect(allyWith({ with_idony: true }, 9)?.id).toBe('idony');
    for (const p of FALLEN_PATROLS) { expect(FALLEN_PARLEY[`parley_${p.id}`], p.id).toBeDefined(); for (const m of p.members) expect(ENEMIES[m], m).toBeDefined(); } expect(new Set(FALLEN_QUEST.map((q) => q.done)).size).toBe(FALLEN_QUEST.length);
  });
  it('every conversation leads only to parts that exist, and none is left over', () => { for (const [id, t] of Object.entries(TALK)) { const to = new Set([...t.start.map((s) => s.node), ...Object.values(t.nodes).flatMap((n) => [n.to, ...(n.fork ?? []).map((f) => f.to), ...(n.choices ?? []).map((c) => c.to)])]); for (const x of to) if (x) expect(t.nodes[x], `${id}.${x}`).toBeDefined(); for (const n of Object.keys(t.nodes)) expect(to.has(n), `${id}.${n} is never said`).toBe(true); } });
  it('the list at the end names decisions and finds that exist', () => {
    const made = new Set(effects().flatMap((e) => ('decision' in e ? [e.decision] : []))); for (const d of FALLEN_DECISIONS) expect(made.has(d), d).toBe(true);
    for (const f of FALLEN_FINDS) expect(FALLEN_INTERACTIONS.some((i) => `used_${i.id}` === f && i.secret), f).toBe(true); expect(FALLEN_INTERACTIONS.filter((i) => i.secret)).toHaveLength(FALLEN_FINDS.length);
  });
  it('every end for the King can be chosen, two of them are hopeful, and all are remembered', () => {
    const fates = effects().flatMap((e) => ('set' in e && e.set === 'king_fate' ? [e.to] : [])); expect(fates.sort()).toEqual(['daughter', 'judged', 'spared']); expect(HOPES.filter((h) => h.chapter === 9)).toHaveLength(1); for (const is of fates) expect(RECAP.some((r) => r.chapter === 9 && r.is === is)).toBe(true);
    const set = new Set(effects().flatMap((e) => ('set' in e ? [e.set] : []))); for (const s of FALLEN_STORIES) { expect(set.has(s.done), s.done).toBe(true); for (const f of s.started) expect(set.has(f), f).toBe(true); }
  });
  it('words that change have a value', () => { for (const n of nodes) for (const m of `${n.who} ${n.text}`.matchAll(/\{(\w+)\}/g)) expect(/^(leader|sixty|cat|interact|listen|inventory|jump|dash|sneak|map)$/.test(m[1]), m[0]).toBe(true); });
  it('everything to use, everybody and every place is in the city', () => {
    const ok = (x: number, z: number, what: string) => expect(keepInCity(x, z), what).toBeNull();
    for (const i of [...FALLEN_INTERACTIONS, ...FALLEN_TRIGGERS]) ok(i.at[0], i.at[2], i.id); for (const p of [...Object.values(SQUARE_AT), ...Object.values(POSTS), IDONY_AT, LAMPLIGHTER_AT, BOY_AT]) ok(p[0], p[2], 'somebody'); for (const p of FALLEN_PATROLS) for (const [x, z] of p.route) ok(x, z, p.id);
    for (const [x, z] of LAMPS) ok(x, z, 'a lamp'); for (const s of [...TABLES, ...Object.values(HIDING), ...Object.values(GROUND)]) ok(s.x, s.z, 'a spot'); expect(new Set(FALLEN_PLACES.map((p) => p.id)).size).toBe(FALLEN_PLACES.length); expect(Math.hypot(HIDING.edric.x - STATUES[2].x, HIDING.edric.z - STATUES[2].z)).toBeLessThan(2);
  });
});

describe('beginning Chapter Nine', () => {
  const finished = () => { const d = readyMade(8); d.stats.level = 21; Object.assign(d.flags, { chapter_eight_complete: true, debt: 'stood', m_choice: 'accept', cat_name: 'Mr Tibbs' }); return d; };
  it('carries everything over, and leaves the old save as it was', () => { const old = finished(), before = JSON.stringify(old), d = carryOver(old); expect([d.chapter, d.stats.level, d.flags.cat_name, d.flags.debt]).toEqual([9, 21, 'Mr Tibbs', 'stood']); expect(d.player.z).toBe(FALLEN_START.z); expect(JSON.stringify(old)).toBe(before); });
  it('leaves what belongs to the moor on the moor, if he sets out from there', () => { const d = finished(); d.places = { 8: { built: [], gathered: ['here'], explored: [], discovered: [] } }; d.visiting = 7; d.gathered = ['there']; const n = carryOver(d); expect([n.places![7]!.gathered, n.places![8]!.gathered, n.visiting, n.gathered]).toEqual([['there'], ['here'], undefined, []]); });
  it('needs a finished Chapter Eight, or offers a ready-made Kael', () => { expect(canCarryOver(readyMade(8))).toBe(false); expect(canCarryOver(finished())).toBe(true); const d = readyMade(9); for (const id of Object.values(d.equipment)) if (id) expect(d.inventory[id], id).toBeTruthy(); for (const id of Object.keys(d.inventory)) expect(ITEMS[id], id).toBeDefined(); });
});
