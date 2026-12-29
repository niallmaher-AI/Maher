/** Enemies who work together: what they may do, that it is always announced, and that every tactic has an answer. */
import { describe, expect, it } from 'vitest';
import { CombatManager } from '../../src/combat/CombatManager';
import type { CombatEvent } from '../../src/combat/CombatTurn';
import { planRound, TACTICS, type Member, type Tactic } from '../../src/combat/Tactics';
import { ENEMIES, type TacticId } from '../../src/data/enemies';
import type { Grade } from '../../src/data/balance';
import { make, KAELS } from '../tools/fights';

const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const member = (id: string, health = 1, heavy = false): Member => ({ def: ENEMIES[id], health, intent: ENEMIES[id].moves.find((m) => !!m.heavy === heavy)!, withdrew: false });
const ONE = [{ health: 1, defending: false }];
/** Every tactic seen in many rounds. */
const seen = (group: Member[], round = 3, last?: TacticId) => { const kinds = new Set<string>(), random = dice(5); for (let i = 0; i < 400; i++) for (const o of planRound(group, ONE, round, random, last)) if (o.tactic) kinds.add(o.tactic.kind); return [...kinds].sort(); };

describe('planning together', () => {
  it('leaves the first round and lonely enemies alone', () => {
    expect(seen([member('marshals_man'), member('marshals_man', 0.2)], 1)).toEqual([]);
    expect(seen([member('marshals_man', 0.2), member('marshals_man', 0)])).toEqual([]);
  });
  it('uses all four when they fit, and never the same one twice running', () => {
    const group = [member('marshals_man'), member('marshals_man', 0.2)];
    expect(seen(group)).toEqual(['flank', 'guard', 'together', 'withdraw']); expect(seen(group, 3, 'flank')).not.toContain('flank');
  });
  it('keeps to what each of them knows, and leaves the first enemies of the game simple', () => {
    expect(seen([member('counted'), member('counted')])).toEqual(['together']);
    expect(seen([member('forsaken_villager'), member('forsaken_soldier', 0.2)])).toEqual([]);
  });
  it('has one tactic at a time, says what it is, and never hides a heavy blow', () => {
    const random = dice(9), group = [member('marshals_man', 0.3), member('marshals_man', 1, true), member('tally_guard')];
    for (let i = 0; i < 500; i++) {
      const orders = planRound(group, ONE, 4, random), busy = orders.filter((o) => o.tactic); expect(new Set(busy.map((o) => o.tactic!.kind)).size).toBeLessThanOrEqual(1);
      for (const o of orders) expect(o.move.telegraph.length).toBeGreaterThan(5);
      if (orders[1].tactic) expect(orders[1].tactic.kind).toBe('withdraw'); // Stepping back is the only thing that lets go of a heavy blow.
    }
  });
  it('uses no chance to choose a target when there is only one, and shares its attacks between two', () => {
    let used = 0; planRound([member('counted')], ONE, 1, () => { used++; return 0.5; }); expect(used).toBe(0);
    const random = dice(3), two = [{ health: 1, defending: false }, { health: 0.5, defending: false }], count = [0, 0];
    for (let i = 0; i < 400; i++) count[planRound([member('counted')], two, 1, random)[0].target]++;
    expect(Math.min(...count)).toBeGreaterThan(140);
    for (let i = 0; i < 50; i++) expect(planRound([member('counted')], [{ health: 0, defending: false }, two[1]], 1, random)[0].target).toBe(1);
  });
});

/** A fight in which the first enemy (and its partner) is already doing something. */
function during(kind: TacticId, ids = ['marshals_man', 'marshals_man']): CombatManager {
  const c = new CombatManager(ids, make(KAELS.camp), {}, () => 0.5); c.enemies.forEach((e) => { e.intent = e.def.moves.find((m) => !m.heavy && !m.blows)!; });
  const set = (i: number, t: Tactic) => { c.enemies[i].tactic = t; };
  set(0, { kind, partner: kind === 'guard' || kind === 'together' ? 1 : undefined }); if (kind === 'together') set(1, { kind, partner: 0, second: true });
  if (kind === 'guard' || kind === 'withdraw') c.enemies[0].intent = { name: 'x', power: 0, blows: 0, telegraph: 'x' };
  return c;
}
const act = (c: CombatManager, action: string, target: number, grade: Grade = 'ordinary') => c.act(action, target, () => grade);
const hurt = (list: CombatEvent[], enemy: number) => list.flatMap((e) => (e.t === 'enemyHurt' && e.enemy === enemy ? [e.amount] : []))[0];
const taken = (list: CombatEvent[]) => list.flatMap((e) => (e.t === 'playerHurt' ? [e.amount] : []));
const spoiled = (list: CombatEvent[]) => list.some((e) => e.t === 'spoiled');

describe('answers to a tactic', () => {
  it('a blow turns back the one who comes from the side, and Defend is weaker against it', () => {
    const left = act(during('flank'), 'attack', 1), turned = act(during('flank'), 'attack', 0);
    expect(spoiled(left)).toBe(false); expect(spoiled(turned)).toBe(true); expect(taken(turned)[0]).toBeLessThan(taken(left)[0] * 0.6);
    const flanked = taken(act(during('flank'), 'defend', 0)); expect(flanked[0]).toBeGreaterThan(flanked[1]);
  });
  it('steel does half to both while one covers the other, and a power goes through and ends it', () => {
    const open = hurt(act(during('flank'), 'attack', 1), 1), covered = act(during('guard'), 'attack', 1);
    expect(hurt(covered, 1)).toBeLessThan(open * 0.62); expect(covered.some((e) => e.t === 'enemyHurt' && e.covered)).toBe(true); expect(taken(covered)).toHaveLength(1);
    const power = act(during('guard'), 'umbra_strike', 1); expect(spoiled(power)).toBe(true); expect(hurt(power, 1)).toBe(hurt(act(during('flank'), 'umbra_strike', 1), 1));
  });
  it('one who withdraws recovers, unless a power or a perfect strike stops it', () => {
    const start = (action: string, grade: Grade) => { const c = during('withdraw'); c.enemies[0].health = 60; return act(c, action, 0, grade); };
    expect(start('attack', 'good').some((e) => e.t === 'enemyHeals')).toBe(true);
    for (const l of [start('attack', 'perfect'), start('umbra_strike', 'ordinary')]) { expect(spoiled(l)).toBe(true); expect(l.some((e) => e.t === 'enemyHeals')).toBe(false); }
  });
  it('a pair does more only if the first blow gets through', () => {
    const badly = act(during('together'), 'attack', 0), well = act(during('together'), 'attack', 0, 'good');
    expect(spoiled(badly)).toBe(false); expect(taken(badly)[1]).toBeGreaterThan(taken(badly)[0]); expect(spoiled(well)).toBe(true); expect(taken(well)[1]).toBeLessThan(taken(well)[0]);
  });
});

it('fights with their own rules have no tactics, unless they ask for them', () => {
  const busy = (rule: object) => { let n = 0; for (let s = 1; s < 30; s++) { const c = new CombatManager(['marshals_man', 'marshals_man'], make(KAELS.camp), rule, dice(s)); for (let i = 0; i < 4 && c.outcome === 'ongoing'; i++) { act(c, 'defend', 0); if (c.enemies.some((e) => e.tactic)) n++; } } return n; };
  expect(busy({ status: () => '' })).toBe(0); expect(busy({})).toBeGreaterThan(10); expect(busy({ status: () => '', tactics: true })).toBeGreaterThan(10); expect(TACTICS.from).toBe(2);
});
