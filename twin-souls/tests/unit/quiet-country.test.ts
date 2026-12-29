import { describe, expect, it } from 'vitest';
import { BOSS, gatekeeperRule, thraleRule, watchRule } from '../../src/combat/BossRules';
import { CombatManager } from '../../src/combat/CombatManager';
import { ALLIES, allyWith } from '../../src/data/allies';
import { DIALOGUE } from '../../src/data/dialogue';
import { ENEMIES } from '../../src/data/enemies';
import { ITEMS } from '../../src/data/items';
import { HOPES } from '../../src/data/legacy';
import { ANNIS_AT, COL_AT, CORIN_AT, EDDA_AT, GATEKEEPER_AT, KERROW_AT, QUIET_DECISIONS, QUIET_FINDS, QUIET_INTERACTIONS, QUIET_PATROLS, QUIET_PLACES, QUIET_QUEST, QUIET_START, QUIET_STORIES, QUIET_TRIGGERS, THRALE_AT, VOSS_AT, VOUCHERS } from '../../src/data/quiet';
import { QUIET_DIALOGUE, QUIET_PARLEY } from '../../src/data/quietTalk';
import { RECAP } from '../../src/data/recap';
import { VISITS } from '../../src/data/visits';
import { canCarryOver, carryOver, readyMade } from '../../src/game/Chapters';
import { GameState } from '../../src/game/GameState';
import { parseSave } from '../../src/game/SaveManager';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { across, crossed, CROSSING_START, everyRank, nextSwap, PASSENGERS, RANK_ANSWER, RANK_START, rankRight, readCrossing, readRank, row, saveCrossing, swap, trouble, wayAcross, type Crossing } from '../../src/story/QuietPuzzles';
import { keepInQuiet, LINE, QX, quietHeight, RIVER, SPACE } from '../../src/world/QuietShape';

const TALK = { ...QUIET_DIALOGUE, ...QUIET_PARLEY }, nodes = Object.values(TALK).flatMap((t) => Object.values(t.nodes));
const effects = () => [...QUIET_INTERACTIONS, ...QUIET_TRIGGERS].flatMap((i) => i.do ?? []).concat(nodes.flatMap((n) => [...(n.do ?? []), ...(n.choices ?? []).flatMap((c) => c.do ?? [])]));
const battle = (foes: string[], rule: ReturnType<typeof watchRule>) => { const state = new GameState(); state.data = readyMade(8); const inventory = new Inventory(state), stats = new PlayerStats(state, inventory), energy = new SpiritEnergy(state, inventory); stats.restore(); energy.fill(); return new CombatManager(foes, { stats, energy, inventory, souls: new TwinSouls(state) }, rule, () => 0.5, undefined, () => 'story'); };

describe('the boat', () => {
  const states = () => { const seen = new Map<string, Crossing>([[saveCrossing(CROSSING_START), CROSSING_START]]), todo = [CROSSING_START]; while (todo.length) { const at = todo.pop()!; for (const who of [...PASSENGERS, null]) { const next = row(at, who); if (next && !trouble(next) && !seen.has(saveCrossing(next))) { seen.set(saveCrossing(next), next); todo.push(next); } } } return [...seen.values()]; };
  it('gets everybody over in seven trips, and can be hinted at from every position', () => { expect(wayAcross(CROSSING_START)).toHaveLength(7); for (const s of states()) if (!crossed(s)) { let at = s; for (const who of wayAcross(s)) { at = row(at, who)!; expect(trouble(at)).toBeNull(); } expect(crossed(at)).toBe(true); } });
  it('never leaves the dog with the sheep, or the sheep with the barley', () => { expect(trouble(row(CROSSING_START, 'dog')!)).toBe('ewe'); expect(trouble(row(CROSSING_START, 'barley')!)).toBe('dog'); expect(trouble(row(CROSSING_START, null)!)).toBeTruthy(); expect(trouble(row(CROSSING_START, 'ewe')!)).toBeNull(); expect(row({ ...CROSSING_START, dog: across('south') }, 'dog')).toBeNull(); });
  it('is kept in the save, and a damaged one begins again', () => { for (const s of states()) expect(readCrossing(saveCrossing(s))).toEqual(s); for (const s of [undefined, '', 'xxxx', 'nssn', true]) expect(readCrossing(s)).toEqual(CROSSING_START); });
});

describe('the front rank', () => {
  it('has one right order, and does not begin in it', () => { expect(everyRank()).toHaveLength(120); expect(everyRank().filter(rankRight)).toEqual([RANK_ANSWER]); expect(RANK_ANSWER).toEqual(['nell', 'hobb', 'dunn', 'ferris', 'ansel']); expect(rankRight(RANK_START)).toBe(false); });
  it('can be put right from any order by following the hints', () => { for (let r of everyRank()) { let n = 0; while (!rankRight(r)) { r = swap(r, nextSwap(r)); expect(++n).toBeLessThan(11); } } });
  it('damaged saves start again', () => { for (const s of [undefined, '', 'ansel,ansel,dunn,hobb,nell', true]) expect(readRank(s)).toEqual(RANK_START); expect(readRank(RANK_ANSWER.join())).toEqual(RANK_ANSWER); });
});

describe('the great fights', () => {
  it('the watch ends when the night does, whoever is still standing', () => { const c = battle(['gate_usher', 'name_taker', 'gate_usher'], watchRule()); for (let i = 0; i < BOSS.watch.rounds; i++) { expect(c.outcome).toBe('ongoing'); c.player.stats.restore(); c.act('defend', 0); } expect(c.outcome).toBe('victory'); expect(c.enemies.every((e) => e.health > 0)).toBe(true); });
  it('on the watch, the fallen get up again', () => { const c = battle(['gate_usher', 'name_taker'], watchRule()); c.enemies[0].health = 0; let rose = false; for (let i = 0; i < 4; i++) { c.player.stats.restore(); if (c.act('defend', 0).some((e) => e.t === 'enemyRises')) rose = true; } expect(rose).toBe(true); expect(c.enemies[0].health).toBeGreaterThan(0); expect(c.enemies[0].health).toBeLessThan(c.enemies[0].maxHealth); });
  it('the Gatekeeper writes with a great stroke that is not broken, and not with one that is', () => {
    const c = battle(['gatekeeper'], gatekeeperRule()); let wrote = 0; for (let i = 0; i < 4 && !wrote; i++) { c.player.stats.restore(); c.act('defend', 0); wrote = c.rule.meter!.value; } expect(wrote).toBe(1); expect(c.power[0]).toBeGreaterThan(1);
    const d = battle(['gatekeeper'], gatekeeperRule()); for (let i = 0; i < 6; i++) { d.player.stats.restore(); d.player.energy.fill(); const heavy = !!d.enemies[0].intent.heavy; d.act(heavy ? 'umbra_strike' : 'defend', 0); if (heavy) break; } expect(d.rule.meter!.value).toBe(0);
  });
  it('one letter comes out again for the swords, and one for everybody who said that they would answer', () => {
    for (const known of [[], VOUCHERS.slice(0, 2), VOUCHERS]) { const c = battle(['gatekeeper'], gatekeeperRule(known)); let n = 0; for (let i = 0; i < 8; i++) { const a = c.actions().find((x) => x.id === 'vouch')!; if (a.blocked) break; const health = c.player.stats.health; expect(c.act('vouch', 0).some((e) => e.t === 'text' && e.text.includes('undefined'))).toBe(false); expect(c.player.stats.health).toBe(health); n++; } expect(n).toBe(known.length + 1); }
  });
  it('the General still remembers', () => expect(battle(['thrale_again'], thraleRule()).enemies[0].def.name).toContain('Thrale'));
});

describe('Edda', () => {
  it('goes with him only in her own country, and nobody living does', () => { expect(allyWith({ with_idony: true, with_edda: true }, 8)?.id).toBe('edda'); expect(allyWith({ with_idony: true, with_edda: true }, 7)?.id).toBe('idony'); expect(allyWith({ with_idony: true }, 8)).toBeUndefined(); expect(allyWith({ with_edda: true }, 9)).toBeUndefined(); expect(ALLIES.filter((a) => a.quiet)).toHaveLength(1); });
});

describe('Chapter Eight story data', () => {
  it('uses real items, enemies and conversations', () => {
    for (const e of effects()) if ('give' in e) expect(ITEMS[e.give], e.give).toBeDefined(); for (const i of QUIET_INTERACTIONS) if (i.talk) expect(DIALOGUE[i.talk], i.talk).toBeDefined();
    for (const p of QUIET_PATROLS) { expect(QUIET_PARLEY[`parley_${p.id}`], p.id).toBeDefined(); expect(p.skipIf).toBe('gate_fate'); for (const m of p.members) expect(ENEMIES[m], m).toBeDefined(); } expect(new Set(QUIET_QUEST.map((q) => q.done)).size).toBe(QUIET_QUEST.length);
  });
  it('every conversation leads only to parts that exist', () => { for (const [id, t] of Object.entries(TALK)) for (const to of [...t.start.map((s) => s.node), ...Object.values(t.nodes).flatMap((n) => [n.to, ...(n.fork ?? []).map((f) => f.to), ...(n.choices ?? []).map((c) => c.to)])]) if (to) expect(t.nodes[to], `${id}.${to}`).toBeDefined(); });
  it('the list at the end names decisions and finds that exist', () => {
    const made = new Set(effects().flatMap((e) => ('decision' in e ? [e.decision] : []))); for (const d of QUIET_DECISIONS) expect(made.has(d), d).toBe(true);
    for (const f of QUIET_FINDS) expect(QUIET_INTERACTIONS.some((i) => `used_${i.id}` === f && i.secret), f).toBe(true); expect(QUIET_INTERACTIONS.filter((i) => i.secret)).toHaveLength(QUIET_FINDS.length);
  });
  it('everybody who can answer for him, every side story and every hope has something behind it', () => {
    const set = new Set(effects().flatMap((e) => ('set' in e ? [e.set] : []))); for (const v of VOUCHERS) expect(set.has(v), v).toBe(true); for (const s of QUIET_STORIES) expect(set.has(s.done), s.done).toBe(true);
    const hopes = HOPES.filter((h) => h.chapter === 8); expect(hopes.length).toBe(2); for (const h of hopes) for (const i of h.if) if ('flag' in i) expect(set.has(i.flag), i.flag).toBe(true); expect(RECAP.filter((r) => r.chapter === 8).length).toBeGreaterThan(10);
  });
  it('every way of meeting the debt can be chosen, and the cause of it is said aloud', () => {
    const values = effects().flatMap((e) => ('set' in e && e.set === 'debt' ? [e.to] : [])); for (const v of ['served', 'won', 'stood', 'guest', 'paid_other']) expect(values, v).toContain(v);
    expect(Object.values(QUIET_DIALOGUE.rd_debt.nodes).some((n) => /YOUR CHOICE AT CAIRNHOLD/.test(String(n.text)))).toBe(true);
  });
  it('words that change have a value: no conversation is left with a gap in it', () => { for (const n of nodes) for (const m of `${n.text}`.matchAll(/\{(\w+)\}/g)) expect(/^(guide|cat|interact|listen|inventory|jump|dash|sneak|map)$/.test(m[1]), m[0]).toBe(true); });
  it('everything to use, everybody and every place is on ground that Kael can reach', () => {
    const ok = (x: number, y: number, z: number, what: string) => { expect(keepInQuiet(x, z), what).toBeNull(); expect(Math.abs(quietHeight(x, z) - y), what).toBeLessThan(0.3); };
    for (const i of [...QUIET_INTERACTIONS, ...QUIET_TRIGGERS]) ok(...i.at, i.id); for (const [i, p] of [EDDA_AT, VOSS_AT, ANNIS_AT, COL_AT, KERROW_AT, THRALE_AT, CORIN_AT, GATEKEEPER_AT].entries()) ok(p[0], p[1], p[2], `person ${i}`); for (const s of [...LINE, SPACE]) ok(s.x, 0, s.z, 'the rank');
    for (const p of QUIET_PATROLS) for (const [x, z] of p.route) ok(x, p.y, z, p.id); for (const p of QUIET_PLACES) expect(keepInQuiet(p.x, p.z), p.id).toBeNull(); expect(keepInQuiet(QX, (RIVER.south + RIVER.north) / 2)).not.toBeNull(); expect(keepInQuiet(QX - 60, 0)).not.toBeNull();
  });
});

describe('beginning Chapter Eight', () => {
  const finished = () => { const d = readyMade(7); d.stats.level = 19; Object.assign(d.flags, { chapter_seven_complete: true, sister_home: true, sword_left: false, cat_name: 'Mr Tibbs', m_choice: 'accept' }); return d; };
  it('carries everything over, and leaves the old save as it was', () => { const old = finished(), before = JSON.stringify(old), d = carryOver(old); expect([d.chapter, d.stats.level, d.flags.cat_name, d.flags.m_choice]).toEqual([8, 19, 'Mr Tibbs', 'accept']); expect(d.player.x).toBe(QUIET_START.x); expect(JSON.stringify(old)).toBe(before); });
  it('needs a finished Chapter Seven, or offers a ready-made Kael with both swords and all of their powers', () => {
    expect(canCarryOver(readyMade(7))).toBe(false); expect(canCarryOver(finished())).toBe(true); const d = readyMade(8); expect(d.inventory.umbra && d.inventory.solara).toBeTruthy(); expect(d.inventory.still_sword).toBeUndefined(); expect([d.equipment.mainHand, d.equipment.offHand]).toEqual(['umbra', 'solara']); expect(d.skills).toContain('eclipse'); expect(new Set(d.skills).size).toBe(d.skills.length); for (const id of Object.values(d.equipment)) if (id) expect(d.inventory[id], id).toBeTruthy(); expect(parseSave(JSON.stringify(d))?.chapter).toBe(8);
  });
  it('the moor can be visited from now on', () => { expect(VISITS[7]!.people.length).toBeGreaterThan(1); for (const p of VISITS[7]!.people) if (p.talk) expect(DIALOGUE[p.talk], p.talk).toBeDefined(); });
});
